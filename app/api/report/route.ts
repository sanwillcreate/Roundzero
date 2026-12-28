import { z } from "zod";
import { config, history, report } from "../../../lib/schema";
import { render } from "../../../lib/report";
export async function POST(req: Request) {
  if (
    Number(req.headers.get("content-length")) > 500000 ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 400 });
  const data = z
    .object({
      config,
      history,
      report,
      date: z.string().max(50),
      seconds: z.number().int().min(0).max(86400),
    })
    .safeParse(await req.json().catch(() => null));
  if (
    !data.success ||
    data.data.history.length !== data.data.report.reviews.length
  )
    return new Response(null, { status: 400 });
  const d = data.data;
  const pdf = await render(d.config, d.history, d.report, d.date, d.seconds);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "attachment; filename=RoundZero.pdf",
      "Cache-Control": "no-store",
    },
  });
}
