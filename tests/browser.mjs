import { chromium } from "playwright";
import PDFDocument from "pdfkit";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const pdf = new PDFDocument({ font: "public/Noto.ttf" });
const parts = [];
pdf.on("data", (b) => parts.push(b));
const ready = new Promise((resolve) => pdf.on("end", resolve));
pdf.text(
  "Asha Rao\nProjects: Built a Postgres payment service with unique transaction keys.\nSkills: SQL, TypeScript",
);
pdf.end();
await ready;
const browser = await chromium.launch({
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const page = await browser.newPage();
try {
  page.setDefaultTimeout(45000);
  page.on("pageerror", (e) => console.log(e.message));
  page.on("response", (r) => {
    if (r.url().includes("/api/")) console.log(r.status(), r.url());
  });
  await page.addInitScript(
    ({ base64, portrait }) => {
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        if (constraints.video) {
          const frame = document.createElement("canvas");
          frame.width = 480;
          frame.height = 600;
          const image = new Image();
          image.src = "data:image/jpeg;base64," + portrait;
          await image.decode();
          const stream = frame.captureStream(10);
          const timer = setInterval(
            () => frame.getContext("2d").drawImage(image, 0, 0, 480, 600),
            100,
          );
          window.cameraTrack = stream.getVideoTracks()[0];
          window.cameraTrack.addEventListener("ended", () =>
            clearInterval(timer),
          );
          return stream;
        }
        const ctx = new AudioContext(),
          out = ctx.createMediaStreamDestination();
        const source = ctx.createBufferSource();
        source.buffer = await ctx.decodeAudioData(
          Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer,
        );
        source.loop = true;
        source.connect(out);
        source.start();
        return out.stream;
      };
    },
    {
      base64: readFileSync("/tmp/roundzero-answer.wav", "base64"),
      portrait: readFileSync("/tmp/rzportrait.jpg", "base64"),
    },
  );
  await page.goto(process.env.TEST_URL || "http://localhost:3842");
  await page.getByText("Start a mock interview").click();
  await page
    .getByPlaceholder("Select or type your own role")
    .fill("Backend Developer");
  await page.locator("summary").click();
  await page.locator("[type=file]").setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.concat(parts),
  });
  await page.waitForFunction(
    () => document.querySelectorAll("textarea")[3]?.value.length > 0,
  );
  assert.match(await page.locator("textarea").nth(1).inputValue(), /Asha Rao/i);
  await page.getByText("Continue to lobby").click();
  await page.getByText("Enable camera").click();
  await page.getByText("Camera ready").waitFor({ timeout: 15000 });
  await page.locator("[type=checkbox]").check();
  await page.getByText("Test microphone").click();
  console.log("testing");
  await page.getByText("Start interview", { exact: true }).click();
  await page.getByText("Listening", { exact: true }).waitFor();
  const opening = await page.locator("article p").innerText();
  await page.getByText("Skip question", { exact: true }).click();
  await page.getByText("Listening", { exact: true }).waitFor();
  assert.notEqual(await page.locator("article p").innerText(), opening);
  await page.waitForTimeout(5200);
  await page.getByText("End interview").click();
  await page.getByText("Preparation plan").waitFor();
  assert.equal(
    await page.evaluate(() => window.cameraTrack.readyState),
    "ended",
  );
  const download = page.waitForEvent("download");
  await page.getByText("Download PDF report").click();
  const file = await download;
  assert.equal(file.suggestedFilename(), "RoundZero.pdf");
  await file.saveAs("/tmp/roundzero-test.pdf");
  console.log("Report downloaded");
} catch (e) {
  console.log(await page.locator("body").innerText());
  throw e;
} finally {
  await browser.close();
}
