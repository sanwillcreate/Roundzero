import { nextQuestion } from "../lib/interview";
import { config, fields } from "../lib/schema";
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
  const history: import("../lib/schema").History = [
    {
      topic: "Project",
      question: "What part of the booking app did you work on?",
      plan: ["Booking flow", "Reliability"],
      answer:
        "My project was simply vibecoded and made using Codex and Claude.",
    },
  ];
  for (const [i, answer] of [
    "I gave Claude the requirements and asked Codex to implement the booking form.",
    "I tested two users trying to book the last seat at the same time.",
    "I asked Codex to check the test against the expected conflict response.",
    "I would ask Codex to write a failing concurrency test first.",
  ].entries()) {
    const t = await nextQuestion(c, history, 280 - i * 25);
    console.log(t.focus, t.question);
    assert.equal(t.focus, i % 2 === 0 ? "workflow" : "engineering");
    history.push({ ...t, answer });
  }
}
run();
