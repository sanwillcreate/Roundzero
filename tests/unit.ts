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
