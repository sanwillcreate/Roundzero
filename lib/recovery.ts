import { Config, History, promptTurn, Turn } from "./schema";

// Only used when generation cannot produce a usable next turn.
const alternatives = {
  workflow: [
    [
      "Task boundaries",
      "What did you decide to handle yourself instead of delegating to the agent?",
      "आपने कौन सा काम एजेंट को देने के बजाय खुद करने का फैसला किया?",
      "कौन सा काम आपने agent को देने के बजाय खुद किया?",
    ],
    [
      "Output verification",
      "How did you check that the agent’s changes worked as intended?",
      "आपने कैसे जाँचा कि एजेंट के बदलाव सही काम कर रहे थे?",
      "आपने agent के changes कैसे verify किए?",
    ],
    [
      "Prompt refinement",
      "If you started again, what would you change about your first prompt?",
      "दोबारा शुरू करने पर आप अपने पहले निर्देश में क्या बदलेंगे?",
      "दोबारा शुरू करते तो अपने पहले prompt में क्या बदलते?",
    ],
    [
      "Context selection",
      "What context would help a coding agent understand the task?",
      "कोडिंग एजेंट को काम समझाने के लिए आप क्या जानकारी देंगे?",
      "Coding agent को task समझाने के लिए आप क्या context देंगे?",
    ],
  ],
  engineering: [
    [
      "Failure handling",
      "What should a user see if a request fails halfway through?",
      "अनुरोध बीच में विफल हो जाए तो उपयोगकर्ता को क्या दिखना चाहिए?",
      "Request बीच में fail हो जाए तो user को क्या दिखना चाहिए?",
    ],
    [
      "Test design",
      "Which edge case would you test before releasing this feature?",
      "इस सुविधा को जारी करने से पहले आप किस खास स्थिति की जाँच करेंगे?",
      "Release से पहले आप कौन सा edge case test करेंगे?",
    ],
    [
      "Troubleshooting",
      "If the application suddenly got slower, what would you check first?",
      "ऐप अचानक धीमा हो जाए तो आप सबसे पहले क्या जाँचेंगे?",
      "App अचानक slow हो जाए तो आप पहले क्या check करेंगे?",
    ],
    [
      "Release safety",
      "How would you safely undo a change that broke the application?",
      "ऐप में खराबी लाने वाले बदलाव को आप सुरक्षित रूप से कैसे हटाएँगे?",
      "App खराब करने वाले change को आप safely कैसे वापस लेंगे?",
    ],
  ],
};
export function recoveryTurn(
  language: Config["Language"],
  history: History,
  focus: Turn["focus"],
) {
  const column = { English: 1, Hindi: 2, Hinglish: 3 }[language];
  const kind = focus ?? "engineering";
  const choices = alternatives[kind];
  const offset =
    history.filter((t) => t.focus === kind).length % choices.length;
  const ordered = [...choices.slice(offset), ...choices.slice(0, offset)];
  const fresh = ordered.filter(
    (row) => !history.some((h) => h.question === row[column]),
  );
  const row =
    fresh.find(
      (row) =>
        !history.some((h) => h.topic.toLowerCase() === row[0].toLowerCase()),
    ) ?? fresh[0];
  if (!row) throw Error("No unused recovery question");
  return promptTurn.parse({
    topic: row[0],
    question: row[column],
    focus,
    followUp: false,
    plan: history[0]?.plan ?? [row[0]],
  });
}
