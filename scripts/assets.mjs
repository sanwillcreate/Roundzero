import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
copyFileSync(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "public/pdf.worker.min.mjs",
);
const dir = "node_modules/@mediapipe/tasks-vision/wasm";
mkdirSync("public/vision", { recursive: true });
for (const f of readdirSync(dir))
  if (f.startsWith("vision_"))
    copyFileSync(dir + "/" + f, "public/vision/" + f);
