"use client";
import { useEffect, useRef, useState } from "react";
import { fields, options, Config, Report, total } from "../lib/schema";
import { consumption, extract, request } from "../lib/client";
import { Camera } from "./camera";
import { Session } from "../lib/session";
const roles = [
  "Software Engineer",
  "Frontend Developer",
  "Backend Developer",
  "AI/ML Engineer",
  "Product Manager",
  "UI/UX Designer",
  "Data Analyst",
  "Business Analyst",
  "Marketing Associate",
  "Sales Executive",
  "Other",
];
const initial: Config = {
  role: "",
  company: "",
  description: "",
  Level: "Fresher / Entry-level",
  Format: "Technical interview",
  Difficulty: "Moderate",
  Minutes: "5",
  Language: "English",
  profile: Object.fromEntries(fields.map((k) => [k, ""])) as Config["profile"],
};
function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
function Wave({ session }: { session: Session }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!,
      meter = session.voice.meter;
    const samples = new Uint8Array(meter.fftSize);
    let frame = 0;
    function draw() {
      meter.getByteTimeDomainData(samples);
      ctx.clearRect(0, 0, 480, 96);
      ctx.fillStyle = "#a7f6bf";
      for (let i = 0; i < 60; i++) {
        const height = Math.min(
          92,
          Math.max(3, Math.abs(samples[i * 30] - 128) * 3),
        );
        ctx.fillRect(i * 8, 48 - height / 2, 4, height);
      }
      frame = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(frame);
  }, [session]);
  return (
    <canvas ref={ref} width="480" height="96" aria-label="Live audio level" />
  );
}
export default function Studio({ limit }: { limit: number }) {
  const [cameraReady, setCameraReady] = useState(false);
  const [step, go] = useState("home"),
    [c, set] = useState(initial),
    [error, warn] = useState(""),
    [busy, work] = useState(""),
    [consent, agree] = useState(false),
    [cc, captions] = useState(true);
  const [report, show] = useState<Report>();
  const [, refresh] = useState(0);
  const [s, setSession] = useState<Session | null>(null);
  const update = () => refresh((n) => n + 1);
  useEffect(() => () => s?.dispose(), [s]);
  function move(page: string) {
    warn("");
    if (page === "lobby") setCameraReady(false);
    go(page);
    window.scrollTo(0, 0);
  }
  function discard() {
    s?.dispose();
    location.reload();
  }
  async function task(label: string, fn: () => Promise<void>) {
    warn("");
    work(label);
    try {
      await fn();
    } catch (e) {
      warn(e instanceof Error ? e.message : "Please retry.");
    } finally {
      work("");
    }
  }
  async function test() {
    s?.dispose();
    setSession(null);
    if (
      !navigator.mediaDevices?.getUserMedia ||
      !window.AudioContext ||
      !window.AudioWorkletNode
    )
      throw Error(
        "Use a recent Chrome or Safari browser on HTTPS or localhost.",
      );
    const next = new Session(c, update, (r) => {
      show(r);
      move("results");
    });
    setSession(next);
    try {
      await next.voice.open();
      next.set("Ready");
    } catch {
      next.dispose();
      setSession(null);
      throw Error(
        "Microphone unavailable. Allow access in site settings, check your input device and retry.",
      );
    }
  }
  async function download() {
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        config: c,
        history: s!.history,
        report,
        date: new Date(s!.start).toLocaleDateString(),
        seconds: s!.elapsed,
      }),
    });
    if (!res.ok) throw Error("Report unavailable. Try again.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await res.blob());
    a.download = "RoundZero.pdf";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  return (
    <main className={step}>
      <header>
        <strong>
          <i /> RoundZero
        </strong>
        {step === "home" ? (
          <nav>
            <a href="#workflow">How it works</a>

            <button onClick={() => move("setup")}>Get started ↗</button>
          </nav>
        ) : (
          <button className="link" onClick={discard}>
            Discard data
          </button>
        )}
      </header>
      {step === "home" && (
        <>
          <section className="hero">
            <small>✳　Technical interviews　 /　 Sarvam AI</small>
            <h1>
              The interview
              <br />
              before the <em>interview.</em>
            </h1>
            <p>
              Practise out loud. Get follow-up questions shaped by your answers
              and a plan for your next round.
            </p>
            <button onClick={() => move("setup")}>
              Start a mock interview　↗
            </button>
            <article className="demo">
              <div className="bar">
                <b>●　Interview preview</b>
                <span>05:00</span>
              </div>
              <div className="speaker">
                <div className="avatar">S</div>
                <div>
                  <b>Shubh　 /　 AI interviewer</b>
                  <p>
                    “You mentioned a slower checkout. How did you isolate the
                    cause?”
                  </p>
                </div>
              </div>
              <div className="sound" aria-hidden="true">
                {Array.from({ length: 46 }, (_, i) => (
                  <span
                    key={i}
                    style={{
                      height:
                        6 +
                        Math.abs(Math.sin(i * 3.8) * Math.cos(i * 0.17)) * 36,
                    }}
                  />
                ))}
              </div>
            </article>
          </section>
          <section id="workflow">
            <small>01 — 03　 /　 How it works</small>
            <h2>From first question to feedback.</h2>
          </section>
          <section className="grid">
            <div>
              <small>01 / Prepare</small>
              <h2>Bring your experience.</h2>
              <p>
                Choose your role and add a resume if you’d like to discuss
                specific projects.
              </p>
            </div>
            <div>
              <small>02 / Speak</small>
              <h2>Follow the conversation.</h2>
              <p>Spend 5–20 minutes answering in English, Hindi or Hinglish.</p>
            </div>
            <div>
              <small>03 / Review</small>
              <h2>See what to refine.</h2>
              <p>
                Sample feedback · You described the fix. Add the latency
                measurement that confirmed it worked.
              </p>
            </div>
          </section>
        </>
      )}
      {step === "setup" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            move("lobby");
          }}
        >
          <small>01 / Technical interview</small>
          <h2>What are you preparing for?</h2>
          <label>
            Target role
            <input
              list="roles"
              required
              minLength={2}
              maxLength={100}
              value={c.role}
              placeholder="Select or type your own role"
              onChange={(e) => set({ ...c, role: e.target.value })}
            />
          </label>
          <datalist id="roles">
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </datalist>
          <div className="pair">
            {(Object.keys(options) as (keyof typeof options)[]).map((k) => (
              <label key={k}>
                {k}
                <select
                  value={c[k]}
                  onChange={(e) => set({ ...c, [k]: e.target.value })}
                >
                  {options[k]
                    .filter((x) => k !== "Minutes" || +x <= limit)
                    .map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                </select>
              </label>
            ))}
            <label>
              Company · optional
              <input
                value={c.company}
                maxLength={100}
                onChange={(e) => set({ ...c, company: e.target.value })}
              />
            </label>
          </div>
          <label>
            Job description · optional
            <textarea
              maxLength={3000}
              value={c.description}
              onChange={(e) => set({ ...c, description: e.target.value })}
            />
          </label>
          <details>
            <summary>Resume or manual profile · optional</summary>
            <p>
              Choosing a PDF sends extracted text to Sarvam for structuring. The
              file stays in your browser. Review or correct the fields below.
            </p>
            <input
              disabled={!!busy}
              aria-label="Resume PDF"
              type="file"
              accept="application/pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file)
                  void task("Reading resume…", async () => {
                    const profile = await request<Config["profile"]>({
                      action: "resume",
                      text: await extract(file),
                    });
                    set((prev) => ({ ...prev, profile }));
                  });
              }}
            />
            {fields.map((k) => (
              <label key={k}>
                {k}
                <textarea
                  rows={2}
                  maxLength={1200}
                  value={c.profile[k]}
                  onChange={(e) =>
                    set({
                      ...c,
                      profile: { ...c.profile, [k]: e.target.value },
                    })
                  }
                />
              </label>
            ))}
          </details>
          <button disabled={!!busy || c.role.trim().length < 2}>
            Continue to lobby　→
          </button>
        </form>
      )}
      {(step === "lobby" || (step === "room" && s && !s.ending)) && (
        <Camera live={step === "room"} ready={setCameraReady} />
      )}
      {step === "lobby" && (
        <section className="narrow">
          <small>02 / Sound check</small>
          <h2>Meet Shubh, your AI interviewer.</h2>
          <p>
            {[
              c.role,
              c.company,
              c.Level,
              c.Format,
              c.Difficulty,
              c.Language,
              c.Minutes + " min",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p>
            Wear headphones. Speak when you see Listening. A short pause submits
            your answer. Say “I don’t know” or “skip” to move to a new topic.
          </p>
          <label>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                agree(e.target.checked);
                if (!e.target.checked) {
                  s?.dispose();
                  setSession(null);
                }
              }}
            />{" "}
            I consent to microphone capture and processing of my answers,
            profile and transcript by RoundZero and Sarvam. The mic test is
            local. RoundZero keeps no recordings or saved sessions. Discard
            clears this tab.
          </label>
          {s && (
            <article className="dark">
              <Wave session={s} />
              Speak to check the meter.
            </article>
          )}
          <div className="row">
            <button
              className="link"
              onClick={() => {
                s?.dispose();
                setSession(null);
                move("setup");
              }}
            >
              Edit setup
            </button>
            {!s || s.status !== "Ready" ? (
              <button
                disabled={!consent || !!busy}
                onClick={() => task("Checking microphone…", test)}
              >
                Test microphone
              </button>
            ) : (
              <button
                disabled={!cameraReady}
                onClick={() => {
                  move("room");
                  void s.ask();
                }}
              >
                Start interview
              </button>
            )}
          </div>
        </section>
      )}
      {step === "room" && s && (
        <section className="room">
          <div className="row">
            <b>
              {c.role} / {c.Format}
            </b>
            <b>{clock(Math.max(0, +c.Minutes * 60 - s.elapsed))}</b>
          </div>
          <article className="dark">
            <div className="portrait">S</div>
            <h2>Shubh</h2>
            <small aria-live="polite">
              {s.status}
              {s.voice.muted && !s.ending ? " · Muted" : ""}
            </small>
            <Wave session={s} />
            {cc && <p aria-live="polite">{s.turn?.question}</p>}
          </article>
          {s.error && (
            <p role="alert">
              {s.error} <button onClick={s.retry}>Retry</button>
            </p>
          )}
          {!s.ending && (
            <div className="row">
              <button
                onClick={() => {
                  s.voice.mute(!s.voice.muted);
                  update();
                }}
              >
                {s.voice.muted ? "Unmute" : "Mute"}
              </button>
              <button
                className="link"
                aria-pressed={cc}
                onClick={() => captions(!cc)}
              >
                Captions {cc ? "on" : "off"}
              </button>
              {s.status === "Speaking" && (
                <button onClick={() => s.voice.source?.stop()}>
                  Interrupt
                </button>
              )}
              {s.voice.listening && (
                <>
                  <button className="link" onClick={() => s.skip()}>
                    Skip question
                  </button>
                  <button onClick={() => s.voice.finish()}>
                    Finish answer
                  </button>
                </>
              )}
              <button className="end" onClick={() => s.end()}>
                End interview
              </button>
            </div>
          )}
          {s.status === "No answers recorded" && (
            <button onClick={discard}>Start over</button>
          )}
        </section>
      )}
      {step === "results" && report && s && (
        <section className="narrow">
          <small>
            Practice assessment / {clock(s.elapsed)} · {c.role}
          </small>
          <h1>
            {total(report)}
            <em> / 100</em>
          </h1>
          <p>{report.summary}</p>
          <div className="row">
            <button
              disabled={!!busy}
              onClick={() => task("Preparing PDF…", download)}
            >
              Download PDF report ↓
            </button>
            <button
              className="link"
              onClick={() => {
                s.dispose();
                setSession(null);
                show(undefined);
                agree(false);
                move("setup");
              }}
            >
              Start another interview
            </button>
          </div>
          <h2>Performance</h2>
          {report.scores.map((v, i) => (
            <div key={i}>
              <b>
                {v.category} · {v.score}
              </b>
              <progress value={v.score} max={100} />
              <p>{v.reason}</p>
            </div>
          ))}
          <h2>Answer review</h2>
          {report.reviews.map((v, i) => (
            <details key={i}>
              <summary>
                {i + 1}. {s.history[i].question} · {v.rating}
              </summary>
              <p>{s.history[i].answer}</p>
              <blockquote>“{v.quote}”</blockquote>
              <b>Strength</b>
              <p>{v.strength}</p>
              <b>To improve</b>
              <p>{v.gap}</p>
              <b>Suggested answer · verify every detail before using</b>
              <p>{v.better}</p>
            </details>
          ))}
          <h2>Preparation plan</h2>
          {report.reviews.map((v, i) => (
            <p key={i}>
              Q{i + 1} · {v.practice}
            </p>
          ))}
          <details>
            <summary>Interview transcript</summary>
            {s.history.map((v, i) => (
              <div key={i}>
                <b>Shubh · {v.question}</b>
                <p>You · {v.answer}</p>
              </div>
            ))}
          </details>
          <p>
            Tab usage · {Math.ceil(consumption.seconds)} seconds sent ·{" "}
            {consumption.characters} speech characters · {consumption.tokens}{" "}
            reported tokens
          </p>
          <p>
            AI-generated practice assessment. Categories have equal weight. This
            is not a validated hiring decision.
          </p>
        </section>
      )}
      {busy && <aside role="status">{busy}</aside>}
      {error && <aside role="alert">{error}</aside>}
    </main>
  );
}
