"use client";
import { useEffect, useRef, useState } from "react";
import { fields, Config, Report } from "../lib/schema";
import { extract, request } from "../lib/client";
import { Brand, Shubh } from "./identity";
import { Role, Progress, Background } from "./setup";
import { Landing } from "./landing";
import { Results } from "./results";
import { ThemeToggle } from "./theme";
import { Camera } from "./camera";
import { Session } from "../lib/session";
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
    let frame = 0,
      last = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    function draw() {
      const now = performance.now();
      if (reduce.matches && now - last < 250) {
        frame = requestAnimationFrame(draw);
        return;
      }
      last = now;
      meter.getByteTimeDomainData(samples);
      ctx.clearRect(0, 0, 480, 96);
      ctx.fillStyle = "#d4fa69";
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
  const [filename, setFile] = useState("");
  const [sample, setSample] = useState("");
  const change = (v: Partial<Config>) => set((prev) => ({ ...prev, ...v }));
  const upload = (file: File) =>
    task("Reading resume…", async () => {
      const profile = await request<Config["profile"]>({
        action: "resume",
        text: await extract(file),
      });
      change({ profile });
      setFile(file.name);
    });
  useEffect(() => {
    if (step !== "home")
      document
        .querySelector<HTMLElement>("#pageTitle")
        ?.focus({ preventScroll: true });
  }, [step]);
  function move(page: string) {
    warn("");
    if (page === "check") setCameraReady(false);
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
  async function playback() {
    const stream = s?.voice.stream;
    if (!stream || !window.MediaRecorder)
      throw Error(
        "Playback is unavailable in this browser. Use the meter to check your input.",
      );
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    const player = new Audio();
    let url = "";
    try {
      await new Promise<void>((resolve, reject) => {
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onerror = () => reject(Error("Could not record the sample."));
        recorder.onstop = () => resolve();
        recorder.start();
        setSample("Speak now. Recording three seconds…");
        setTimeout(() => {
          if (recorder.state === "recording") recorder.stop();
        }, 3000);
      });
      url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
      player.src = url;
      setSample("Playing your sample…");
      await new Promise<void>((resolve, reject) => {
        player.onended = () => resolve();
        player.onerror = () =>
          reject(Error("Playback failed. Check your audio output."));
        player.play().catch(reject);
      });
    } finally {
      player.pause();
      if (url) URL.revokeObjectURL(url);
      setSample("");
    }
  }
  const setup = ["role", "background", "check"].includes(step);
  function back() {
    if (step === "check") {
      s?.dispose();
      setSession(null);
      agree(false);
    }
    move(
      step === "check" ? "background" : step === "background" ? "role" : "home",
    );
  }
  return (
    <main className={step}>
      <header className="wrap spread">
        <Brand />
        <nav>
          {step === "home" && (
            <>
              <a href="#workflow">How it works</a>
              <a href="#assessment">Assessment</a>
            </>
          )}
          <ThemeToggle />
          {step === "home" ? (
            <button onClick={() => move("role")}>Start practising</button>
          ) : (
            <button className="plain" onClick={discard}>
              Discard data
            </button>
          )}
        </nav>
      </header>
      {step === "home" && <Landing start={() => move("role")} />}
      {setup && (
        <div className="wizard">
          <Progress step={step} />
          <h1 id="pageTitle" tabIndex={-1}>
            {step === "role"
              ? "What's your next round?"
              : step === "background"
                ? "Make it personal."
                : "Ready when you are."}
          </h1>
          {step !== "check" && (
            <form
              key={step}
              onSubmit={(e) => {
                e.preventDefault();
                if (!busy && c.role.trim().length >= 2)
                  move(step === "role" ? "background" : "check");
              }}
            >
              {step === "role" ? (
                <Role c={c} change={change} />
              ) : (
                <Background
                  {...{ c, change, limit, filename, upload }}
                  busy={!!busy}
                />
              )}
              <div className="spread bottom">
                <button
                  type="button"
                  className="secondary"
                  onClick={back}
                  disabled={!!busy}
                >
                  Back
                </button>
                <button disabled={!!busy || c.role.trim().length < 2}>
                  {step === "role" ? "Continue" : "Continue to mic check"}
                </button>
              </div>
            </form>
          )}
          {step === "check" && (
            <section className="config">
              <b>
                {c.role}
                {c.company && " at " + c.company}
              </b>
              <p>
                {[
                  c.Level,
                  c.Format,
                  c.Difficulty,
                  c.Language,
                  c.Minutes + " min",
                ].join(" · ")}
              </p>
            </section>
          )}
        </div>
      )}
      {(step === "check" || step === "room") && (
        <div className="devices">
          {step === "room" && s && (
            <section className="call">
              <div className="spread strip">
                <b id="pageTitle" tabIndex={-1}>
                  {c.role}
                </b>
                <time aria-label="Time remaining">
                  {clock(Math.max(0, +c.Minutes * 60 - s.elapsed))}
                </time>
              </div>
              <div className="stage">
                <Shubh />
              </div>
              <article className="callInfo">
                <div className="spread">
                  <b>
                    Shubh <span>AI interviewer</span>
                  </b>
                  <strong data-state={s.status} role="status">
                    {s.status}
                    {s.voice.muted && !s.ending ? " · Muted" : ""}
                  </strong>
                </div>
                <Wave session={s} />
                {cc && <p aria-live="polite">{s.turn?.question}</p>}
              </article>
            </section>
          )}
          {(step === "check" || !s?.ending) && (
            <Camera
              key="camera"
              live={step === "room"}
              ready={setCameraReady}
            />
          )}
          {step === "check" && (
            <section className="micro">
              <b>Microphone</b>
              <p>
                Speak to check the level. You can record and replay a
                three-second sample on this device.
              </p>
              {s && (
                <div className="meter">
                  <Wave session={s} />
                </div>
              )}
              {s?.status === "Ready" ? (
                <button
                  className="secondary"
                  disabled={!!busy}
                  onClick={() => task("Testing audio…", playback)}
                >
                  Record and play back
                </button>
              ) : (
                <button
                  disabled={!consent || !!busy}
                  onClick={() => task("Checking microphone…", test)}
                >
                  Test microphone
                </button>
              )}
            </section>
          )}
        </div>
      )}
      {step === "check" && (
        <div className="wizard">
          <label className="consent">
            <input
              type="checkbox"
              checked={consent}
              disabled={!!busy}
              onChange={(e) => {
                agree(e.target.checked);
                if (!e.target.checked) {
                  s?.dispose();
                  setSession(null);
                }
              }}
            />
            I allow microphone capture and processing of my profile, answers and
            transcript by RoundZero and Sarvam. RoundZero keeps no recordings or
            saved sessions.
          </label>
          <p>
            Shubh will start with your projects. Speak when you see Listening.
            Pause to submit an answer, or say “I don’t know” to move on.
          </p>
          <div className="spread bottom">
            <button className="secondary" disabled={!!busy} onClick={back}>
              Back
            </button>
            <button
              disabled={
                !cameraReady || !consent || s?.status !== "Ready" || !!busy
              }
              onClick={() => {
                if (s) {
                  move("room");
                  void s.ask();
                }
              }}
            >
              Start interview
            </button>
          </div>
          <small role="status">
            {!consent
              ? "Confirm consent to test your microphone."
              : s?.status !== "Ready"
                ? "Test your microphone to continue."
                : !cameraReady
                  ? "Complete the camera check to start."
                  : "Camera and microphone ready."}
          </small>
        </div>
      )}
      {step === "room" && s && (
        <section className="controls">
          {s.error && (
            <p role="alert">
              {s.error} <button onClick={s.retry}>Retry</button>
            </p>
          )}
          {!s.ending && (
            <div className="actions">
              <button
                aria-pressed={s.voice.muted}
                onClick={() => {
                  s.voice.mute(!s.voice.muted);
                  update();
                }}
              >
                {s.voice.muted ? "Unmute" : "Mute"}
              </button>
              <button
                className="secondary"
                aria-pressed={cc}
                onClick={() => captions(!cc)}
              >
                Captions {cc ? "on" : "off"}
              </button>
              {s.status === "Speaking" && (
                <button
                  className="secondary"
                  onClick={() => s.voice.source?.stop()}
                >
                  Interrupt
                </button>
              )}
              {s.voice.listening && (
                <button className="secondary" onClick={() => s.voice.finish()}>
                  Finish answer
                </button>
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
        <Results
          s={s}
          report={report}
          time={clock(s.elapsed)}
          busy={!!busy}
          download={() => task("Preparing PDF…", download)}
          again={() => {
            s.dispose();
            setSession(null);
            show(undefined);
            agree(false);
            move("role");
          }}
        />
      )}
      {busy && <aside role="status">{sample || busy}</aside>}
      {error && (
        <aside role="alert">
          {error}
          <button className="secondary" onClick={() => warn("")}>
            Dismiss
          </button>
        </aside>
      )}
    </main>
  );
}
