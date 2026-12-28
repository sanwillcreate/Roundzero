import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/session/route";
import { config, history, total, Report } from "../lib/schema";
test("deny cross origin requests before processing", async () => {
  const response = await POST(
    new Request("https://example.org", {
      method: "POST",
      headers: { origin: "https://elsewhere.org", host: "example.org" },
    }),
  );
  assert.equal(response.status, 403);
});
test("reject oversized audio before parsing", async () => {
  const response = await POST(
    new Request("https://example.org", {
      method: "POST",
      headers: { "content-length": "2500000" },
    }),
  );
  assert.equal(response.status, 413);
});
test("reject invalid sessions and empty answers", () => {
  assert.equal(config.safeParse({ role: "", Minutes: "60" }).success, false);
  assert.equal(
    history.safeParse([
      { topic: "A", plan: ["A"], question: "Why?", answer: " " },
    ]).success,
    false,
  );
});
test("weight categories equally", () => {
  assert.equal(total({ scores: [{ score: 49 }, { score: 70 }] } as Report), 60);
});
import { Reminders, away } from "../lib/gaze";
test("require sustained deviation and a return between four reminders", () => {
  const r = new Reminders();
  for (let i = 0; i < 5; i++) {
    const t = i * 12000;
    assert.equal(r.sample(t, true), false);
    assert.equal(r.sample(t + 2900, true), false);
    assert.equal(r.sample(t + 3000, true), i < 4);
    assert.equal(r.sample(t + 9000, true), false);
    r.sample(t + 10000, false);
    r.sample(t + 11000, false);
  }
  assert.equal(r.count, 4);
});
test("missing tracking interrupts the timer and blinks ignore iris measurements", () => {
  const r = new Reminders();
  r.sample(0, true);
  r.sample(2700, null);
  assert.equal(r.sample(3100, true), false);
  assert.equal(away([0.5, 0.5, 0.5, 0], [0.5, 0.5]), false);
  assert.equal(away([0.5, 0.5, 0.5, 0], [0.5, 0.5, 0.7, 0]), true);
  assert.equal(away([0.5, 0.5, 0.5, 0], [0.7, 0.5]), true);
});
