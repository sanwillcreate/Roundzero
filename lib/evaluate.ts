import { reason } from "./sarvam";
import { Config, History, report } from "./schema";
export async function evaluate(config: Config, history: History) {
  const attempted = history
    .map(({ question, answer }, i) => ({ question, answer, number: i + 1 }))
    .filter((t) => t.answer !== "[Skipped]");
  if (!attempted.length) throw Error("No answers to evaluate");
  const result = await reason(
    report,
    `Evaluate only actual answers, in English. Evaluate technical answers for the chosen role and level. Treat [Skipped] and admissions of uncertainty without an answer as unanswered, with insufficient evidence. Give a specific concept to study without inventing an attempt. Never infer personality, intelligence, employability, emotion, accent or vocal qualities. Select 3-6 demonstrated dimensions from clarity, structure, relevance, accuracy, depth, reasoning and technical domain knowledge. Equal weights. 0–24 missing or incorrect, 25–49 partial, 50–74 correct core with gaps, 75–89 clear and supported, 90–100 precise with nuanced evidence. Cite supplied original question numbers in reasons. Return {"summary":"executive summary","scores":[{"category":"name","score":integer,"reason":"evidence"}],"reviews":[{"rating":"Strong or Developing or Needs work","quote":"short exact substring of original answer in original script","strength":"supported strength or insufficient evidence","gap":"specific missing knowledge or refinement","better":"first-person template using ONLY stated facts and bracketed blanks for missing details. Never add metrics, tools, actions, employers or outcomes absent from this answer","practice":"specific preparation exercise tied to answer"}]}. Exactly one review per answer in order. Keep each review under 90 words.`,
    {
      config,
      history: attempted,
    },
    1500 + attempted.length * 420,
  );
  if (result.reviews.length !== attempted.length)
    throw Error("Evidence mismatch");
  let index = 0;
  const reviews = result.reviews;
  result.reviews = history.map((t) =>
    t.answer !== "[Skipped]"
      ? reviews[index++]
      : {
          rating: "Skipped" as const,
          quote: "[Skipped]",
          strength: "No answer submitted.",
          gap: "Not assessed — " + t.topic.slice(0, 200),
          better:
            "No answer to revise. Try explaining the key concept in your own words.",
          practice:
            "Revisit " +
            t.topic.slice(0, 200) +
            " and answer this question aloud with one concrete example.",
        },
  );
  if (attempted.length < history.length)
    result.summary = (
      "Scores cover attempted questions only. " + result.summary
    ).slice(0, 500);
  for (const [i, r] of result.reviews.entries()) {
    if (!history[i].answer.includes(r.quote))
      r.quote = history[i].answer.slice(0, 240);
    const numbers = r.better.match(/\d+(?:[.,]\d+)?/g) || [];
    if (numbers.some((n) => !history[i].answer.includes(n)))
      r.better =
        history[i].answer + " [Add verified details here: " + r.gap + "]";
  }
  return result;
}
