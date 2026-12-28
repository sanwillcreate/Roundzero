import { nextQuestion } from "../lib/interview";
import { config, fields } from "../lib/schema";
import { call, speak } from "../lib/sarvam";
import assert from "node:assert/strict";
async function run() {
  const c = config.parse({
    role: "Backend Developer",
    Language: "English",
    Level: "Junior",
    Minutes: "5",
    Difficulty: "Moderate",
    Format: "Technical interview",
    company: "TargetCo",
    description: "",
    profile: Object.fromEntries(fields.map((k) => [k, ""])),
  });
  c.profile.Experience =
    "Backend intern at Cedar Labs. Built a transaction monitor.";
  const first = await nextQuestion(c, [], 300);
  console.log(first.question);
  assert.match(first.question, /Cedar/i);
  const answer = "I wrote a Web3 event listener that tracked failed transfers.";
  const second = await nextQuestion(c, [{ ...first, answer }], 270);
  console.log(second.question);
  const audio = await speak(
    "What did you build for your Web3 project?",
    "English",
  );
  const form = new FormData();
  form.set("model", "saaras:v4");
  form.set("language_code", "en-IN");
  form.set("mode", "transcribe");
  form.set(
    "file",
    new Blob([new Uint8Array(Buffer.from(audio, "base64"))], {
      type: "audio/wav",
    }),
    "sample.wav",
  );
  console.log((await call("speech-to-text", form)).transcript);
}
run();
