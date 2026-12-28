import { POST } from "../app/api/session/route";
import { speak } from "../lib/sarvam";
import { fields } from "../lib/schema";
import { render } from "../lib/report";
import { writeFileSync } from "node:fs";
async function run() {
  const config = {
    role: "Backend Developer",
    Language: "English",
    Level: "Junior",
    Minutes: "5",
    Difficulty: "Moderate",
    Format: "Technical interview",
    company: "",
    description: "",
    profile: Object.fromEntries(fields.map((k) => [k, ""])),
  };
  const history: object[] = [];
  async function send(action: string, form?: FormData) {
    const response = await POST(
      new Request("http://localhost/api/session", {
        method: "POST",
        body:
          form || JSON.stringify({ config, action, history, remaining: 290 }),
      }),
    );
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    return data;
  }
  const { turn } = await send("next");
  console.log(turn.question);
  const audio = await speak(
    "I built a payment service with Postgres. We used a unique transaction key to avoid charging customers twice.",
    "English",
  );
  writeFileSync("/tmp/roundzero-answer.wav", Buffer.from(audio, "base64"));
  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(Buffer.from(audio, "base64"))], {
      type: "audio/wav",
    }),
    "test.wav",
  );
  form.append("language", "English");
  const { text } = await send("stt", form);
  console.log(text);
  history.push({ ...turn, answer: text });
  console.log((await send("next")).turn.question);
  const report = await send("evaluate");
  console.log(report.scores.length, report.reviews.length);
  writeFileSync(
    "/tmp/roundzero-test.pdf",
    await render(
      config as Parameters<typeof render>[0],
      history as Parameters<typeof render>[1],
      report,
      "28 Dec 2026",
      45,
    ),
  );
}
run();
