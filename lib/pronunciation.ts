// Speech-only aliases. Keep the original spelling in captions, history and reports.
export function spokenText(text: string) {
  return text
    .replace(/\bw\s*e\s*b[ -]?(?:3(?:\.0)?|three)\b/gi, "web three")
    .replace(/\bweb[ -]?2(?:\.0)?\b/gi, "web two")
    .replace(
      /\b(node|next|vue|react|express|nest)\.?js\b/gi,
      (_, name: string) => name.toLowerCase() + " jay ess",
    )
    .replace(/\bpostgresql\b/gi, "Postgres Q L")
    .replace(/\bgraphql\b/gi, "graph Q L")
    .replace(/\bhtml5\b/gi, "H T M L five")
    .replace(/\bcss3\b/gi, "C S S three")
    .replace(/\bk8s\b/gi, "Kubernetes")
    .replace(/\bwebsocket(s?)\b/gi, "web socket$1")
    .replace(/\bgithub\b/gi, "git hub")
    .replace(/\bci\s*\/\s*cd\b/gi, "C I and C D");
}
