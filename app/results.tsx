import { Report, total } from "../lib/schema";
import type { Session } from "../lib/session";
import { consumption } from "../lib/client";
export function Results({
  s,
  report,
  time,
  download,
  again,
  busy,
}: {
  s: Session;
  report: Report;
  time: string;
  download: () => void;
  again: () => void;
  busy: boolean;
}) {
  const c = s.config;
  function questionLink(i: number) {
    const id = "q" + i;
    return (
      <a
        href={"#" + id}
        aria-label={"Review question " + (i + 1)}
        onClick={() => {
          const section = document.getElementById(id);
          if (section instanceof HTMLDetailsElement) {
            section.open = true;
            section.querySelector("summary")?.focus({ preventScroll: true });
          }
        }}
      >
        Q{i + 1}
      </a>
    );
  }
  return (
    <section className="wrap results">
      <div className="spread">
        <div>
          <h1 id="pageTitle" tabIndex={-1}>
            Your assessment
          </h1>
          <p>
            {c.role} · {c.Format} · {time}
          </p>
        </div>
        <div className="actions">
          <button disabled={busy} onClick={download}>
            Download PDF report
          </button>
          <button className="secondary" onClick={again} disabled={busy}>
            Start another interview
          </button>
        </div>
      </div>
      <div className="overview paper">
        <div>
          <small>Overall score</small>
          <strong>
            {total(report)}
            <span> / 100</span>
          </strong>
        </div>
        <p>{report.summary}</p>
      </div>
      <div className="columns insights">
        {(["strength", "gap"] as const).map((k) => (
          <section key={k}>
            <h2>{k === "strength" ? "Strengths" : "What to improve"}</h2>
            {report.reviews.slice(0, 3).map((v, i) => (
              <p key={i}>
                {questionLink(i)} {v[k]}
              </p>
            ))}
          </section>
        ))}
      </div>
      <h2>Performance</h2>
      <div className="scores">
        {report.scores.map((v, i) => (
          <section key={i}>
            <div className="spread">
              <b>{v.category}</b>
              <b>{v.score}/100</b>
            </div>
            <progress aria-label={v.category} value={v.score} max={100} />
            <p>{v.reason}</p>
          </section>
        ))}
      </div>
      <section className="plan">
        <h2>Preparation plan</h2>
        {report.reviews.map((v, i) => (
          <p key={i}>
            {questionLink(i)} {v.practice}
          </p>
        ))}
      </section>
      <h2>Answer review</h2>
      {report.reviews.map((v, i) => (
        <details key={i} id={"q" + i} className="review">
          <summary>
            <small>
              Question {i + 1} · {v.rating}
            </small>
            {s.history[i].question}
          </summary>
          <b>Your answer</b>
          <p>{s.history[i].answer}</p>
          <blockquote>“{v.quote}”</blockquote>
          <b>Strength</b>
          <p>{v.strength}</p>
          <b>To improve</b>
          <p>{v.gap}</p>
          <b>Suggested answer</b>
          <p>{v.better}</p>
          <small>
            Check the details against your experience before using this answer.
          </small>
        </details>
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
      <details>
        <summary>Session usage</summary>
        <p>
          This tab used {Math.ceil(consumption.seconds)} seconds of audio,{" "}
          {consumption.characters} speech characters and {consumption.tokens}{" "}
          reported tokens.
        </p>
      </details>
      <small>
        AI-generated practice assessment with equally weighted categories. This
        is not a validated hiring decision.
      </small>
    </section>
  );
}
