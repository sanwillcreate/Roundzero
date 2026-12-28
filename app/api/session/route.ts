import { z } from "zod";
import { config, history, profile, fields, options } from "../../../lib/schema";
import { usage, call, reason, ServiceError, speak } from "../../../lib/sarvam";
import { nextQuestion } from "../../../lib/interview";
import { evaluate } from "../../../lib/evaluate";
export const maxDuration = 60;
const limits = new Map<string, number>();
let minute = 0;
const fail = (error: string, status: number) =>
  Response.json({ error }, { status });
export async function POST(req: Request) {
  const meter = { tokens: 0, characters: 0 };
  return usage.run(meter, async () => {
    const response = await handle(req);
    response.headers.set("X-Tokens", String(meter.tokens));
    response.headers.set("X-Characters", String(meter.characters));
    response.headers.set("Cache-Control", "no-store");
    return response;
  });
}
async function handle(req: Request) {
  if (
    req.headers.has("origin") &&
    !["https://", "http://"].some(
      (prefix) =>
        req.headers.get("origin") === prefix + req.headers.get("host"),
    )
  )
    return fail("Origin rejected", 403);
  const now = Math.floor(Date.now() / 60000);
  if (now !== minute) {
    limits.clear();
    minute = now;
  }
  const ip = req.headers.get("x-real-ip") || "local";
  const n = (limits.get(ip) || 0) + 1;
  limits.set(ip, n);
  if (n > 35 || limits.size > 500)
    return fail("Please wait a minute before retrying.", 429);
  if (Number(req.headers.get("content-length")) > 2000000)
    return fail("Input too large", 413);
  try {
    if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
      const f = await req.formData(),
        file = f.get("file"),
        lang = z.enum(options.Language).parse(f.get("language"));
      if (
        !(file instanceof File) ||
        !file.type.startsWith("audio/") ||
        file.size > 1500000
      )
        return fail("Invalid audio", 400);
      const body = new FormData();
      body.set("file", file);
      body.set("model", "saaras:v4");
      body.set("mode", lang === "Hinglish" ? "codemix" : "transcribe");
      body.set("language_code", lang === "English" ? "en-IN" : "hi-IN");
      const text = z
        .string()
        .parse((await call("speech-to-text", body)).transcript);
      return Response.json({ text });
    }
    const input = await req.json();
    if (input.action === "resume")
      return Response.json(
        await reason(
          profile,
          "Extract only explicit resume facts. Include the candidate full name from the heading in Name. Omit phone, email and address. Return a JSON object with all these exact keys, each a plain string under 1200 characters, empty if missing: " +
            fields.join(", "),
          z.string().max(16000).parse(input.text),
          2400,
        ),
      );
    const data = z
      .object({
        config,
        history,
        action: z.enum(["next", "end", "evaluate"]),
        remaining: z.number().min(0).max(1200),
      })
      .safeParse(input);
    if (!data.success)
      return fail("Check your settings or shorten the input.", 400);
    const { config: c, history: h, action, remaining } = data.data;
    if (+c.Minutes > Number(process.env.MAX_MINUTES || 20))
      return fail("Duration exceeds server limit.", 400);
    if (action === "evaluate" && h.length)
      return Response.json(await evaluate(c, h));
    if (action === "end")
      return Response.json({
        audio: await speak(
          c.Language === "English"
            ? "Thank you for your time. That concludes our interview. Your feedback will be ready shortly."
            : "आपके समय के लिए धन्यवाद। इंटरव्यू समाप्त हुआ।",
          c.Language,
        ),
      });
    if (action !== "next" || h.length >= 20 || !remaining)
      return fail("Session complete", 400);
    const turn = await nextQuestion(c, h, remaining);
    if (!h.length) {
      const cue =
        c.Language === "English"
          ? "Hi, I’m Shubh. Good to meet you! Please look into the camera as we talk. "
          : c.Language === "Hindi"
            ? "नमस्ते, मैं शुभ हूँ। कृपया बातचीत के दौरान कैमरे की ओर देखें। "
            : "Hi, मैं शुभ हूँ। Interview के दौरान please camera की तरफ़ देखिए। ";
      turn.question = cue + turn.question;
    }
    return Response.json({
      turn,
      audio: await speak(turn.question, c.Language),
    });
  } catch (e) {
    return fail(
      e instanceof ServiceError
        ? e.message
        : "Could not verify the response. Please retry.",
      502,
    );
  }
}
