import { reason } from "./sarvam";
import { Config, History, report } from "./schema";
export async function evaluate(config: Config, history: History) {
  const result = await reason(
    report,
    `Evaluate only actual answers, in English. Evaluate technical answers for the chosen role and level. For coding-agent workflow questions assess the candidate’s demonstrated judgment in directing, checking or improving agent work, limited to what was asked. Include agent workflow as a separate category when explored. Never reward or penalize tool use itself or assume generated code was written manually. Assess engineering reasoning independently. Judge project warm-ups on the contribution described, without expecting technical detail that was never requested. Treat admissions of uncertainty without an answer as unanswered, with insufficient evidence. Give a specific concept to study without inventing an attempt. Never infer personality, intelligence, employability, emotion, accent or vocal qualities. Select 3-6 demonstrated dimensions from clarity, structure, relevance, accuracy, depth, reasoning, agent workflow when explored and technical domain knowledge. Equal weights. 0–24 missing or incorrect, 25–49 partial, 50–74 correct core with gaps, 75–89 clear and supported, 90–100 precise with nuanced evidence. Cite supplied original question numbers in reasons. Return {"summary":"executive summary","scores":[{"category":"name","score":integer,"reason":"evidence"}],"reviews":[{"rating":"Strong or Developing or Needs work","quote":"short exact substring of original answer in original script","strength":"supported strength or insufficient evidence","gap":"specific missing knowledge or refinement","better":"first-person template using ONLY stated facts and bracketed blanks for missing details. Never add metrics, tools, actions, employers or outcomes absent from this answer","practice":"specific preparation exercise tied to answer"}]}. Exactly one review per answer in order. Keep each review under 90 words.`,
    {
      config,
      history: history.map(({ question, answer, focus }, i) => ({
        question,
        answer,
        focus,
        number: i + 1,
      })),
    },
    1500 + history.length * 420,
  );
  if (result.reviews.length !== history.length)
    throw Error("Evidence mismatch");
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
