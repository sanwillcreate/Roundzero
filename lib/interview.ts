import { recoveryTurn } from "./recovery";
import { ZodError } from "zod";
import { assisted, agentFocus, focusPrompt, mentionsAgent } from "./agent-work";
import { reason } from "./sarvam";
import { Config, History, promptTurn, Turn } from "./schema";

export function declined(answer: string) {
  const text = answer.toLowerCase().replace(/[’']/g, "").trim();
  return (
    /\b(no (?:prior )?(?:projects?|experience)|(?:haven't|havent|never) (?:built|worked on|done) (?:any|a) projects?|dont have (?:any |a )?(?:experience|projects?))\b/.test(
      text,
    ) ||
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
    (last.answer.trim().split(/\s+/).length < 4 &&
      !(
        history.length === 1 &&
        /project|प्रोजेक्ट|परियोजना/i.test(last.question) &&
        !/^(maybe|nothing|none|no|yes|nope|not really)[.! ]*$/i.test(
          last.answer,
        )
      ))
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
export function openingInstruction({ profile }: Config) {
  const work = [profile.Experience, profile.Internships].some((v) => v.trim());
  const projects = profile.Projects.trim();
  const focus = work
    ? "Choose one real employer or internship from Experience or Internships. Name the company exactly if present. Ask about the candidate's own contribution there, mentioning a specific project if explicitly linked to that company."
    : projects
      ? "Choose one interesting role-relevant project from Projects. Mention its exact name or a distinctive detail and ask what part they built themselves."
      : "Invite them to pick a project they enjoyed, including a personal or course project, and describe their contribution. Do not assume prior work experience.";
  return (
    "Start with one relaxed project warm-up. The host already greeted them. No introductions, camera instructions, theory, quizzes or deep technical probes yet. Set followUp false. " +
    focus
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
  const focus =
    last && (!declined(last.answer) || (!last.focus && assisted(last.answer)))
      ? agentFocus(history)
      : undefined;
  const instruction = focus
    ? focusPrompt(focus, history)
    : !last
      ? openingInstruction(config)
      : history.length === 1 && !mustMove(history) && remaining > 40
        ? "This is the second and last warm-up. Pick one specific detail in their first answer. Ask what they personally built, why they chose that approach or how they solved a challenge there. Use a short natural lead-in drawn from their words. Set followUp true. If they have no such experience, move straight to an accessible technical scenario with followUp false."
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
    agentContext: focus
      ? history.find((t) => assisted(t.answer))?.answer.slice(0, 1200)
      : undefined,
  };
  let rejected: Turn | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    let turn: Turn;
    try {
      turn = await reason(
        promptTurn,
        `You are Shubh, a technical interviewer at RoundZero. Speak in ${language}. Return {"plan":["2-5 technical subjects as separate strings"],"topic":"specific technical concept","followUp":false,"question":"spoken turn"}. Interview only on agent-assisted software development, technical concepts, design decisions, debugging and practical tradeoffs appropriate to this role, level, projects, difficulty and time. No HR, behavioural, management or live coding exercises. Ask one focused question under 30 words, never two requests joined by 'and'. Sound conversational. Ground references only in explicit profile facts and spoken answers. Never treat the target employer or job description as work history. After the opening warm-up, ease into role-specific technical scenarios using the conversation as context. Speak directly with contractions, plain language and one idea per turn. Do not use a scripted acknowledgement or repeat their answer back to them. Never invent candidate experience or assume a disputed technical premise. Do not mention job level or narrate your instructions. Avoid stock transitions, routine praise and giving solutions. If the candidate explicitly passes on the question, briefly acknowledge it and switch to a fresh, approachable question in a different subject. Never return to a skipped subject or repeat an earlier question in different words. ${rejected && last && !focus ? "Pick a completely unrelated technical fundamental in a single question of under 20 words with followUp false." : instruction}`,
        { ...data, rejected },
        450,
      );
    } catch (error) {
      // Bad model JSON is recoverable. Surface provider outages and authentication errors.
      if (!(error instanceof ZodError || error instanceof SyntaxError))
        throw error;
      if (!last && attempt === 1) throw error;
      if (focus) break;
      continue;
    }
    turn.focus = focus;
    if (!last || focus) turn.followUp = false;
    if (focus === "workflow" && !mentionsAgent(turn.question)) {
      break;
    }
    // Only shorten compound questions when the first clause stands on its own.
    if (/^(what|why|when|which|how|where)\b/i.test(turn.question))
      turn.question = turn.question.replace(
        /,? and (?:how|what|why|when|where|which) (?:did|do|would|could|was|were) [^?]+\?$/i,
        "?",
      );
    if (acceptable(turn, history) && (!rejected || !turn.followUp)) {
      if (!focus && last && similar(last.topic, turn.topic, 0.65))
        turn.followUp = true;
      return turn;
    }
    if (focus) break;
    rejected = turn;
  }
  return recoveryTurn(config.Language, history, focus);
}
