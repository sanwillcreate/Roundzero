import PDFDocument from "pdfkit";
import { Config, History, Report, total } from "./schema";
export function render(
  c: Config,
  h: History,
  r: Report,
  date: string,
  seconds: number,
) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 52,
    font: "public/Noto.ttf",
    info: { Title: "RoundZero practice assessment" },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (b) => chunks.push(b));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  const ink = "#142e2a",
    green = "#067354";
  function line(text: string, size = 11, color = ink) {
    doc
      .fontSize(size)
      .fillColor(color)
      .text(text, { lineGap: 2 })
      .moveDown(0.45);
  }
  function heading(title: string) {
    if (doc.y > 680) doc.addPage();
    line(title, 15, green);
  }
  line("RoundZero    /    PRACTICE ASSESSMENT", 13, green);
  line(c.profile.Name || "Interview review", 24);
  line(
    [
      c.role,
      c.Level,
      c.Format,
      date,
      Math.floor(seconds / 60) + "m " + (seconds % 60) + "s",
    ].join("   ·   "),
  );
  line(
    "AI-generated practice feedback only. This is not a validated hiring decision.",
    10,
  );
  line(total(r) + " / 100", 32, green);
  line(r.summary);
  heading("Performance by category");
  for (const s of r.scores)
    line(s.category + "    " + s.score + "/100   —   " + s.reason);
  doc.addPage();
  heading("Preparation roadmap");
  r.reviews.forEach((v, i) => line(i + 1 + ". " + v.practice));
  h.forEach((t, i) => {
    const v = r.reviews[i];
    heading("Question " + (i + 1) + "   /   " + v.rating);
    line(t.question, 13);
    line("Your answer   ·   " + t.answer);
    line("Strength   ·   " + v.strength);
    line("Improve   ·   " + v.gap);
    line("Suggested answer   ·   " + v.better);
  });
  doc.end();
  return result;
}
