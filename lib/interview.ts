import { reason } from "./sarvam";
import { Config, History, promptTurn, Turn } from "./schema";

export function declined(answer: string) {
  const text = answer.toLowerCase().replace(/[’']/g, "").trim();
  return (
    text === "[skipped]" ||
    /\b(skip|pass on this|next question|move on|dont know|do not know|no idea|cant answer|cannot answer|not sure|dont remember|not familiar|give up|pata nahi|pata nhi|nahi pata|nahi aata|yaad nahi|agla sawaal|next please)\b|^(pass|idk)[.! ]*$|पता नहीं|नहीं पता|नहीं आता|याद नहीं|अगला सवाल|अगला प्रश्न|स्किप/u.test(
      text,
    )
  );
}
function words(text: string) {
  return new Set(
    text
      .toLowerCase()
      .match(/[\p{L}\p{M}\p{N}]+/gu)
      ?.filter(
        (w) =>
          ![
            "a",
            "the",
            "an",
            "your",
            "you",
            "would",
            "how",
            "can",
            "could",
            "what",
            "is",
            "in",
            "of",
            "do",
            "to",
            "please",
            "tell",
            "me",
            "explain",
            "and",
            "for",
            "about",
            "let",
            "lets",
            "okay",
            "now",
            "move",
            "on",
            "it",
            "का",
            "की",
            "के",
            "आप",
            "है",
            "क्या",
            "में",
            "कैसे",
          ].includes(w),
      ) || [],
  );
}
function similar(a: string, b: string, threshold: number) {
  const x = words(a),
    y = words(b);
  const common = [...x].filter((w) => y.has(w)).length;
  return (
    a.trim().toLowerCase() === b.trim().toLowerCase() ||
    (common > 0 && common / Math.min(x.size, y.size) >= threshold)
  );
}
export function mustMove(history: History) {
  const last = history.at(-1);
  return (
    !last ||
    last.followUp === true ||
    declined(last.answer) ||
    last.answer.trim().split(/\s+/).length < 4
  );
}
export function acceptable(turn: Turn, history: History) {
  if (history.some((h) => similar(h.question, turn.question, 0.75)))
    return false;
  const last = history.at(-1);
  if (
    last &&
    declined(last.answer) &&
    /you (mentioned|said|used|built|described)|your (project|previous|experience)|आपने/i.test(
      turn.question,
    )
  )
    return false;
  if (turn.followUp && mustMove(history)) return false;
  return !history.some(
    (h) =>
      (h !== last || mustMove(history)) && similar(h.topic, turn.topic, 0.65),
  );
}
export async function nextQuestion(
  config: Config,
  history: History,
  remaining: number,
) {
  const last = history.at(-1);
  const language =
    config.Language === "English"
      ? "English only"
      : config.Language === "Hindi"
        ? "Hindi in Devanagari"
        : "Hinglish mixing Devanagari Hindi and Latin English";
  const instruction = !last
    ? "Introduce yourself briefly and open with a concrete technical question."
    : mustMove(history)
      ? "Use one short standalone question on an unused topic with a different example. After a pass, lower difficulty to a basic concept, under 22 words. Never attribute any tools, projects or statements to the candidate. Do not probe, rephrase or teach the last question. Set followUp to false."
      : "Only if the answer has a concrete technical detail worth exploring, ask one deeper question about that detail with followUp true and the same topic label. Otherwise change topics.";
  const data = {
    config,
    remaining,
    history: history.map(({ topic, question, answer, followUp }, i) => ({
      topic,
      question,
      followUp,
      answer: i < history.length - 3 ? answer.slice(0, 450) : answer,
    })),
    plan: history[0]?.plan,
  };
  let rejected: Turn | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    const turn: Turn = await reason(
      promptTurn,
      `You are Shubh, a technical interviewer at RoundZero. Speak in ${language}. Return {"plan":["2-5 technical subjects as separate strings"],"topic":"specific technical concept","followUp":false,"question":"spoken turn"}. Interview only on technical concepts, design decisions, debugging and practical tradeoffs appropriate to this role, level, projects, difficulty and time. No HR, behavioural, management or live coding exercises. Ask one focused question under 30 words, never two requests joined by 'and'. Sound conversational. Only for a follow-up may you reference a concrete fact explicitly given in the last answer. Never invent candidate experience or assume a disputed technical premise. Do not mention job level or narrate your instructions. Avoid stock transitions, routine praise and giving solutions. If the candidate is stuck, declines or cannot answer in any language, briefly acknowledge it and switch to a fresh, approachable question in a different subject. Never return to a skipped subject or repeat an earlier question in different words. ${rejected ? "Pick a completely unrelated technical fundamental in a single question of under 20 words with followUp false." : instruction}`,
      { ...data, rejected },
      450,
    );
    if (acceptable(turn, history) && (!rejected || !turn.followUp)) {
      if (last && similar(last.topic, turn.topic, 0.65)) turn.followUp = true;
      return turn;
    }
    rejected = turn;
  }
  throw Error("Repeated technical question");
}
