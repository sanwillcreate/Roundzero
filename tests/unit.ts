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
import { declined, acceptable, mustMove } from "../lib/interview";
import { fields, options } from "../lib/schema";
const previous = {
  topic: "Database indexing",
  question: "How would you choose a database index?",
  answer: "I don't know how to answer that.",
  plan: ["Database indexing", "Caching"],
};
test("only technical interviews can be submitted", () => {
  const settings = {
    role: "Backend Developer",
    Level: "Junior",
    Minutes: "5",
    Difficulty: "Moderate",
    Language: "English",
    profile: Object.fromEntries(fields.map((k) => [k, ""])),
    company: "",
    description: "",
  };
  assert.equal("Format" in options, false);
  assert.equal(
    config.safeParse({ ...settings, Format: "Mixed" }).success,
    false,
  );
  assert.equal(
    config.safeParse({ ...settings, Format: "Technical interview" }).success,
    true,
  );
});
test("spoken passes retire the current topic", () => {
  for (const answer of [
    "I don’t know",
    "Skip this please",
    "I don’t know",
    "मुझे नहीं पता",
    "Mujhe pata nahi hai",
    "Can we move on?",
  ]) {
    assert.equal(declined(answer), true);
    const h = [{ ...previous, answer }];
    assert.equal(
      acceptable(
        { ...previous, question: "Which column should be indexed?" },
        h,
      ),
      false,
    );
    assert.equal(
      acceptable(
        {
          topic: "Caching",
          question: "How do you invalidate a cache?",
          plan: previous.plan,
        },
        h,
      ),
      true,
    );
  }
});
test("block repeated wording and consecutive probes", () => {
  const answered = {
    ...previous,
    answer: "I would index the most selective column.",
  };
  assert.equal(mustMove([answered]), false);
  assert.equal(
    acceptable(
      { ...previous, question: "How do you choose a database index?" },
      [answered],
    ),
    false,
  );
  assert.equal(mustMove([{ ...answered, followUp: true }]), true);
  assert.equal(mustMove([{ ...answered, answer: "Maybe an index" }]), true);
});
test("never credit a skipped answer with a made-up project", () => {
  assert.equal(
    acceptable(
      {
        topic: "Caching",
        plan: previous.plan,
        question:
          "You mentioned using Redis. Which eviction policy would you choose?",
      },
      [previous],
    ),
    false,
  );
});
import { spokenText } from "../lib/pronunciation";
import { openingInstruction } from "../lib/interview";
test("technical speech aliases preserve unrelated words", () => {
  assert.equal(
    spokenText("Web3, WEB 3.0, W E B 3, web-three."),
    "web three, web three, web three, web three.",
  );
  assert.equal(
    spokenText("Web30 with Node.js and K8s"),
    "Web30 with node jay ess and Kubernetes",
  );
});
test("start with prior work, then projects, with an open invitation if no resume", () => {
  const c = config.parse({
    role: "Backend Developer",
    Level: "Junior",
    Minutes: "5",
    Difficulty: "Moderate",
    Format: "Technical interview",
    Language: "English",
    profile: Object.fromEntries(fields.map((k) => [k, ""])),
    company: "TargetCo",
    description: "",
  });
  assert.match(openingInstruction(c), /personal or course project/);
  c.profile.Projects = "Example project";
  assert.match(openingInstruction(c), /from Projects/);
  c.profile.Internships = "Example internship";
  assert.match(openingInstruction(c), /employer or internship/);
  assert.equal(declined("I don't have any projects yet"), true);
});
test("a short project name can lead into a contribution question", () => {
  const opening = {
    ...previous,
    question: "Which project did you enjoy most?",
    answer: "Streamline",
  };
  assert.equal(mustMove([opening]), false);
  assert.equal(mustMove([{ ...opening, answer: "I don't know" }]), true);
});
import { assisted, agentFocus } from "../lib/agent-work";
test("recognise agent use without assuming every API integration is agent-assisted", () => {
  for (const text of [
    "I vibe coded the site",
    "I used Claude Code",
    "I didn't write code, I used Codex",
    "Maine Codex se banaya",
    "मैंने क्लॉड की मदद ली",
  ])
    assert.equal(assisted(text), true, text);
  for (const text of [
    "I wrote the service myself",
    "I didn't use Codex",
    "I integrated the Claude API for search",
  ])
    assert.equal(assisted(text), false, text);
});
test("balance agent decisions with engineering, then resume ordinary interviewing", () => {
  const h: import("../lib/schema").History = [
    { ...previous, answer: "I vibecoded it with Codex and Claude" },
  ];
  for (const focus of [
    "workflow",
    "engineering",
    "workflow",
    "engineering",
    "workflow",
    "engineering",
  ] as const) {
    assert.equal(agentFocus(h), focus);
    h.push({ ...previous, focus, answer: "I tested the result." });
  }
  assert.equal(agentFocus(h), undefined);
});

test("vibe coded answer continues to speech synthesis after invalid or repeated drafts", async (t) => {
  const originalKey = process.env.SARVAM_API_KEY;
  process.env.SARVAM_API_KEY = "unit-test";
  t.after(() => {
    if (originalKey === undefined) delete process.env.SARVAM_API_KEY;
    else process.env.SARVAM_API_KEY = originalKey;
  });
  const opening = {
    topic: "Project",
    question: "How did you build it?",
    answer: "It was vibe coded.",
    plan: ["Project", "Testing"],
  };
  const drafts = [
    "{",
    JSON.stringify({ ...opening, question: "How did you build it?" }),
    JSON.stringify({ ...opening, question: "Which framework did you use?" }),
    JSON.stringify({ question: "What did the agent do?" }),
  ];
  let spoken = "";
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/text-to-speech")) {
      spoken = JSON.parse(String(init.body)).text;
      return Response.json({ audios: ["a".repeat(120)] });
    }
    return Response.json({
      choices: [{ message: { content: drafts.shift() } }],
    });
  });
  const settings = {
    role: "Developer",
    Language: "English",
    Level: "Junior",
    Minutes: "5",
    Difficulty: "Moderate",
    Format: "Technical interview",
    company: "",
    description: "",
    profile: Object.fromEntries(fields.map((k) => [k, ""])),
  };
  for (let i = 0; i < 4; i++) {
    const response = await POST(
      new Request("http://localhost/api/session", {
        method: "POST",
        body: JSON.stringify({
          action: "next",
          config: settings,
          remaining: 220,
          history: [opening],
        }),
      }),
    );
    assert.equal(response.status, 200);
    const { turn } = await response.json();
    assert.equal(turn.focus, "workflow");
    assert.match(turn.question, /agent/i);
    assert.equal(spoken, turn.question);
    assert.notEqual(turn.question, opening.question);
  }
  assert.equal(drafts.length, 0);
});
