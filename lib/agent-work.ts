import type { History } from "./schema";

const tool =
  /\b(?:codex|claude(?: code)?|cursor|copilot|windsurf|chatgpt|gemini|ai agents?|coding agents?|ai tools?|ai assistants?)\b|कोडेक्स|क्लॉड|क्लॉउड कोड|कोपायलट|एजेंट/i;
const vibe = /\bvibe[ -]?cod(?:e[ds]?|ing)\b|वाइब कोड/i;
export function assisted(answer: string) {
  const text = answer.toLowerCase().replace(/[’']/g, "");
  if (
    /\b(?:(?:didnt|did not|dont|never|havent) (?:really )?(?:use|used|try|tried|work with|rely on)|without|no)\b.{0,16}(?:codex|claude|copilot|cursor|agents?|ai\b|vibe)|इस्तेमाल नहीं|use nahi/.test(
      text,
    )
  )
    return false;
  if (vibe.test(text) || /\bai[- ](?:generated|assisted)\b/.test(text))
    return true;
  if (
    /\b(?:integrated|called|consumed)\b.{0,30}\bapi\b/.test(text) &&
    !/(?:wrote|generated|coded|assisted)/.test(text)
  )
    return false;
  return (
    tool.test(text) &&
    (/\b(?:used?|using|with|via|helped|asked|prompted|built|made|wrote|generated|coded|coding|se|kiya)\b|की मदद|इस्तेमाल|से बनाया|ने बनाया/.test(
      text,
    ) ||
      text.split(/\s+/).length <= 4)
  );
}
export function agentFocus(history: History) {
  const start = history.findIndex((t) => assisted(t.answer));
  if (start < 0) return;
  const turns = history.slice(start + 1);
  const count = turns.filter((t) => t.focus === "workflow").length;
  if (!count) return "workflow";
  if (turns.at(-1)?.focus === "workflow") return "engineering";
  if (count < 3) return "workflow";
}
export function focusPrompt(
  focus: "workflow" | "engineering",
  history: History,
) {
  if (focus === "engineering")
    return "Switch to practical engineering. Ask one specific question about the software's expected behaviour, a failure case, debugging or a design tradeoff. Tie it to a feature they actually mentioned, or pose an explicit hypothetical for their role. Do not mention tool names or ask how they used agents this turn. Never assume they hand-wrote generated code or know obscure library internals. Use a fresh topic and followUp false.";
  const n = history.filter((t) => t.focus === "workflow").length;
  const angle = [
    "how they scoped a task, supplied context or split work between the agents they used",
    "how they verified or corrected generated output, or what they would change in their instructions next time",
    "how they would improve the agent workflow, set boundaries or decide when to take over manually",
  ][n];
  return `The candidate used coding agents. Ask ONE conversational question about ${angle}. Choose one angle that hasn't been answered. Explicitly mention the coding tool they named or say 'the coding agent'. Focus on their own judgment. No framework trivia or implementation deep dive. Do not presume a specific mistake, process or division of labour. Use a distinct, specific topic label and followUp false.`;
}
export function mentionsAgent(question: string) {
  return (
    tool.test(question) ||
    vibe.test(question) ||
    /\b(?:agents?|prompt(?:ing|s)?|ai|generated code)\b|प्रॉम्प्ट|एआई/i.test(
      question,
    )
  );
}
