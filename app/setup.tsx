import { useState } from "react";
import { Config, fields, options } from "../lib/schema";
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
];
export function Progress({ step }: { step: string }) {
  const index = ["role", "background", "check"].indexOf(step);
  return (
    <ol className="progress">
      {["Your role", "Your background", "Mic check"].map((title, i) => (
        <li
          key={title}
          aria-current={index === i ? "step" : undefined}
          className={index >= i ? "done" : ""}
        >
          <span>0{i + 1}</span> {title}
        </li>
      ))}
    </ol>
  );
}
type Props = { c: Config; change: (v: Partial<Config>) => void };
function Choice({
  name,
  c,
  change,
  limit = 20,
}: Props & { name: keyof typeof options; limit?: number }) {
  return (
    <fieldset>
      <legend>
        {
          {
            Minutes: "Interview duration",
            Level: "Experience level",
            Language: "Language",
            Difficulty: "Difficulty",
          }[name]
        }
      </legend>
      <div className={"choices " + name}>
        {options[name]
          .filter((x) => name !== "Minutes" || +x <= limit)
          .map((x) => (
            <label key={x}>
              <input
                type="radio"
                name={name}
                checked={c[name] === x}
                onChange={() => change({ [name]: x })}
              />
              <span>
                {x}
                {name === "Minutes" ? " min" : ""}
              </span>
            </label>
          ))}
      </div>
    </fieldset>
  );
}
export function Role({ c, change }: Props) {
  const [open, toggle] = useState(false),
    [active, highlight] = useState(-1);
  const suggestions = roles.filter((r) =>
    r.toLowerCase().includes(c.role.toLowerCase().trim()),
  );
  function choose(role: string) {
    change({ role });
    toggle(false);
    highlight(-1);
  }
  return (
    <>
      <div className="search">
        <label htmlFor="role">Target role</label>
        <input
          id="role"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open && !!suggestions.length}
          aria-controls="roles"
          aria-activedescendant={
            open && active >= 0 ? "role" + active : undefined
          }
          required
          minLength={2}
          maxLength={100}
          value={c.role}
          placeholder="Select or type your own role"
          onChange={(e) => {
            change({ role: e.target.value });
            toggle(true);
            highlight(-1);
          }}
          onFocus={() => toggle(true)}
          onBlur={() => {
            toggle(false);
            highlight(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              toggle(false);
              highlight(-1);
            }
            if (e.key === "Enter" && open && suggestions[active]) {
              e.preventDefault();
              choose(suggestions[active]);
            }
            if (
              ["ArrowUp", "ArrowDown"].includes(e.key) &&
              suggestions.length
            ) {
              e.preventDefault();
              toggle(true);
              const i =
                e.key === "ArrowDown"
                  ? (active + 1) % suggestions.length
                  : active <= 0
                    ? suggestions.length - 1
                    : active - 1;
              highlight(i);
              requestAnimationFrame(() =>
                document
                  .getElementById("role" + i)
                  ?.scrollIntoView({ block: "nearest" }),
              );
            }
          }}
        />
        <ul
          id="roles"
          role="listbox"
          aria-label="Role suggestions"
          hidden={!open || !suggestions.length}
        >
          {suggestions.map((r, i) => (
            <li
              role="option"
              aria-selected={active === i}
              id={"role" + i}
              key={r}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(r)}
            >
              {r}
            </li>
          ))}
        </ul>
      </div>
      <Choice name="Level" c={c} change={change} />
      <fieldset>
        <legend>Interview type</legend>
        <label className="format">
          <input type="radio" checked readOnly name="type" />
          <span>
            <b>{c.Format}</b>
            <small>
              Discuss projects, technical decisions and practical problems out
              loud.
            </small>
          </span>
        </label>
      </fieldset>
    </>
  );
}
export function Background({
  c,
  change,
  limit,
  upload,
  busy,
  filename,
}: Props & {
  limit: number;
  upload: (f: File) => void;
  busy: boolean;
  filename: string;
}) {
  const [drag, hover] = useState(false);
  return (
    <>
      <div>
        <b>
          Resume <small>Optional</small>
        </b>
        <label
          className={"drop " + (drag ? "hover" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            hover(true);
          }}
          onDragLeave={() => hover(false)}
          onDrop={(e) => {
            e.preventDefault();
            hover(false);
            const f = e.dataTransfer.files[0];
            if (f && !busy) upload(f);
          }}
        >
          <input
            type="file"
            aria-label="Resume PDF"
            accept="application/pdf"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
              e.target.value = "";
            }}
          />
          <b>
            {busy ? "Reading resume…" : filename || "Drop your resume here"}
          </b>
          <span>{filename ? "Replace PDF" : "Choose a PDF"}</span>
          <small>Up to 5 MB and 10 pages</small>
        </label>
        <small>
          The PDF stays on this device. Sarvam receives the extracted text to
          organise your profile.
        </small>
      </div>
      <details key={filename} open={!!filename}>
        <summary>
          {filename ? "Review your profile" : "Add profile details manually"}
        </summary>
        {fields.map((k) => (
          <label className="field" key={k}>
            {k}
            <textarea
              rows={k === "Name" ? 1 : 3}
              disabled={busy}
              maxLength={1200}
              value={c.profile[k]}
              onChange={(e) =>
                change({ profile: { ...c.profile, [k]: e.target.value } })
              }
            />
          </label>
        ))}
      </details>
      <label>
        Company <small>Optional</small>
        <input
          maxLength={100}
          value={c.company}
          onChange={(e) => change({ company: e.target.value })}
        />
      </label>
      <label>
        Job description <small>Optional</small>
        <textarea
          rows={3}
          maxLength={3000}
          value={c.description}
          onChange={(e) => change({ description: e.target.value })}
        />
      </label>
      <Choice name="Language" c={c} change={change} />
      <Choice name="Difficulty" c={c} change={change} />
      <Choice name="Minutes" c={c} change={change} limit={limit} />
    </>
  );
}
