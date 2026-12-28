import { Bars, Shubh } from "./identity";
const steps = [
  [
    "Make it personal.",
    "Choose your target role, experience level and upload your resume.",
  ],
  [
    "Take the interview.",
    "Speak naturally with an AI interviewer that adapts to your answers.",
  ],
  [
    "Know what to improve.",
    "Get detailed feedback, personalised scores and a downloadable assessment.",
  ],
];
export function Landing({ start }: { start: () => void }) {
  return (
    <>
      <section className="hero wrap">
        <div>
          <h1>
            The interview
            <br />
            before the
            <br />
            <em>interview.</em>
          </h1>
          <p>
            Practise real interviews out loud. Get questions that adapt to your
            answers and know exactly what to improve before your next round.
          </p>
          <button className="primary" onClick={start}>
            Start a mock interview
          </button>
        </div>
        <article className="preview paper" aria-label="Example interview">
          <div className="spread strip">
            <b>Technical interview</b>
            <span>Preview</span>
          </div>
          <div className="stage">
            <Shubh />
          </div>
          <div className="quote">
            <div className="spread">
              <b>
                Shubh <span>AI interviewer</span>
              </b>
              <Bars />
            </div>
            <p>
              “You said checkout was slow. How did you find out what was causing
              it?”
            </p>
          </div>
        </article>
      </section>
      <section id="workflow" className="band">
        <div className="wrap">
          <h2>How it works</h2>
          <div className="steps">
            {steps.map(([title, copy], i) => (
              <article key={title}>
                <span>0{i + 1}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section id="assessment" className="wrap showcase">
        <div>
          <h2>What you’ll practise</h2>
          <p>
            Take a technical interview built around your role. Talk through a
            project, explain a design choice or describe how you checked code an
            agent wrote.
          </p>
          <p>
            Practise in English, Hindi or Hinglish for 5 to 20 minutes.
            Afterwards, review your answers alongside specific suggestions in a
            downloadable PDF.
          </p>
          <button onClick={start}>Start practising</button>
        </div>
        <article className="paper sample">
          <div className="strip spread">
            <b>Sample assessment</b>
            <span>Example only</span>
          </div>
          <div className="pad">
            <h3>Answer structure</h3>
            <div className="scoreline">
              <progress
                aria-label="Example structure score"
                value="75"
                max="100"
              />
              <b>75/100</b>
            </div>
            <b>What worked</b>
            <p>You described how you traced a slow database query.</p>
            <b>Next time</b>
            <p>
              Close with the before-and-after checkout times so the listener can
              see how much the fix helped.
            </p>
          </div>
        </article>
      </section>
    </>
  );
}
