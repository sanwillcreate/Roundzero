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
    margins: { top: 82, bottom: 66, left: 46, right: 46 },
    font: "public/Noto.ttf",
    info: { Title: "RoundZero practice assessment" },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (b) => chunks.push(b));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  const ink = "#191816",
    green = "#d4fa69",
    purple = "#c8b8ff",
    coral = "#ff9678";
  const left = 46,
    width = doc.page.width - left * 2;
  doc
    .registerFont("body", "public/Noto.ttf")
    .registerFont("display", "public/type/display.ttf")
    .registerFont("bold", "public/type/bold.ttf");
  let page = 0;
  function stamp(
    text: string,
    x: number,
    y: number,
    size: number,
    font = "bold",
  ) {
    doc
      .font(font)
      .fontSize(size)
      .fillColor(ink)
      .text(text, x, y, { lineBreak: false });
  }
  function decorate() {
    page++;
    doc
      .save()
      .rect(0, 0, doc.page.width, doc.page.height)
      .fill("#fffef9")
      .restore();
    doc.rect(left, 33, 17, 17).lineWidth(1.3).fillAndStroke(green, ink);
    stamp("RoundZero", left + 24, 30, 17);
    stamp("TECHNICAL INTERVIEW", left + width - 113, 37, 10);
    doc
      .moveTo(left, 62)
      .lineTo(left + width, 62)
      .stroke(ink);
    doc
      .moveTo(left, 788)
      .lineTo(left + width, 788)
      .lineWidth(0.75)
      .stroke(ink);
    stamp(
      "AI-generated practice feedback only. This is not a validated hiring decision.",
      left,
      799,
      9,
    );
    stamp(String(page).padStart(2, "0"), left + width - 16, 798, 10);
    doc.x = left;
    doc.y = 82;
    doc.font("body").fontSize(11).fillColor(ink);
  }
  decorate();
  doc.on("pageAdded", decorate);
  function room(height: number) {
    if (doc.y + height > 770 && doc.y > 83) doc.addPage();
  }
  function line(text: string, size = 11, font = "body", after = 10) {
    doc
      .font(font)
      .fontSize(size)
      .fillColor(ink)
      .text(text, left, doc.y, { width, lineGap: 2 });
    doc.y += after;
  }
  function section(text: string) {
    room(96);
    doc.y += 8;
    line(text, 22, "display", 14);
  }
  function label(text: string, content: string) {
    doc.font("body").fontSize(11);
    const height = doc.heightOfString(content, { width, lineGap: 2 });
    room(height < 500 ? height + 32 : 80);
    line(text, 11, "bold", 4);
    line(content);
  }
  line("Your assessment", 32, "display");
  if (c.profile.Name) line(c.profile.Name, 15);
  line(
    [
      c.role,
      c.Level,
      date,
      Math.floor(seconds / 60) + "m " + (seconds % 60) + "s",
    ].join("   /   "),
    10,
  );
  room(125);
  doc.y += 4;
  const top = doc.y;
  doc.rect(left, top, width, 65).lineWidth(1.4).fillAndStroke(green, ink);
  stamp("Overall score", left + 16, top + 22, 15);
  stamp(String(total(r)), left + width - 115, top + 9, 36, "display");
  stamp("/ 100", left + width - 53, top + 30, 13);
  doc.y = top + 86;
  line(r.summary);
  section("Performance by category");
  for (const v of r.scores) {
    doc.font("body").fontSize(11);
    const needed =
      doc.heightOfString(v.reason, { width, lineGap: 2 }) +
      doc.heightOfString(v.category, { width: width - 70 }) +
      42;
    room(needed);
    const y = doc.y;
    stamp(v.score + " / 100", left + width - 53, y, 11);
    doc
      .font("body")
      .fontSize(11)
      .text(v.category, left, y, { width: width - 70 });
    const bar = doc.y + 3;
    doc.rect(left, bar, width, 6).fill("#e6e4dc");
    if (v.score > 0)
      doc.rect(left, bar, (width * v.score) / 100, 6).fill(purple);
    doc.y = bar + 11;
    line(v.reason, 10, "body", 9);
  }
  if (page === 1) doc.addPage();
  room(182);
  section("Preparation plan");
  r.reviews.forEach((v, i) => label("Question " + (i + 1), v.practice));
  room(210);
  section("Answer review");
  h.forEach((turn, i) => {
    const v = r.reviews[i];
    room(135);
    const y = doc.y;
    doc
      .rect(left, y, width, 30)
      .lineWidth(1.1)
      .fillAndStroke(
        v.rating === "Strong"
          ? green
          : v.rating === "Developing"
            ? purple
            : coral,
        ink,
      );
    stamp("Question " + (i + 1) + "   /   " + v.rating, left + 10, y + 7, 11);
    doc.y = y + 42;
    line(turn.question, 13);
    label("Your answer", turn.answer);
    label("Strength", v.strength);
    label("What to improve", v.gap);
    label("Suggested answer", v.better);
    doc.y += 12;
  });
  doc.end();
  return result;
}
