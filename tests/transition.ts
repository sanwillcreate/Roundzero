import assert from "node:assert/strict";
import { nextQuestion } from "../lib/interview";
import { config, fields, History } from "../lib/schema";
async function run() {
  const c = config.parse({
    role: "Backend Developer",
    Language: "English",
    Level: "Junior",
    Minutes: "5",
    Difficulty: "Moderate",
    Format: "Technical interview",
    company: "",
    description: "",
    profile: Object.fromEntries(fields.map((k) => [k, ""])),
  });
  const history: History = [
    {
      question: "How would you choose a database index?",
      topic: "Database indexing",
      answer: "Sorry, I don't know the answer to that one.",
      plan: ["Database indexing", "API design", "Caching"],
    },
  ];
  for (const answer of ["I don’t know", "I am not sure about that either.", ""]) {
    const turn = await nextQuestion(c, history, 200);
    console.log(turn.topic, turn.question);
    assert.ok(!turn.followUp);
    assert.doesNotMatch(turn.question, /\b(index|indexes|indexing|indices)\b/i);
    history.push({ ...turn, answer });
  }
}
run();
