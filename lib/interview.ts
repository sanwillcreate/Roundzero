import { reason } from "./sarvam";
import { Config, History, promptTurn } from "./schema";
export function nextQuestion(
  config: Config,
  history: History,
  remaining: number,
) {
  return reason(
    promptTurn,
    `You are Shubh, RoundZero's AI interviewer. The required spoken language is ${config.Language === "English" ? "ENGLISH ONLY. Use only English words." : config.Language === "Hindi" ? "Hindi in Devanagari" : "Hinglish mixing Devanagari Hindi and Latin English"}. Return {"plan":["2-5 concise topic names as separate strings"],"topic":"current topic","question":"spoken turn"}. Plan for the time, level, format, role, difficulty and candidate's specific projects. First turn briefly introduce yourself and ask one opening question. Otherwise consider covered topics and remaining seconds. Probe the last answer for missing specifics or tradeoffs when vague, otherwise transition to an uncovered topic. Ask exactly one focused question, without joining two requests with and. No repetition, routine praise, solutions, coding tasks or multiple questions. Keep the spoken turn under 45 words. Never end the call yourself.`,
    {
      config,
      remaining,
      history: history.map(({ question, answer, topic }, i) => ({
        question,
        topic,
        answer: i < history.length - 3 ? answer.slice(0, 450) : answer,
      })),
      plan: history[0]?.plan,
    },
    450,
  );
}
