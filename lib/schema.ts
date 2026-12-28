import { z } from "zod";
export const fields = [
  "Name",
  "Education",
  "Skills",
  "Experience",
  "Internships",
  "Projects",
  "Achievements",
  "Certifications",
] as const;
export const profile = z.record(z.enum(fields), z.string().max(1200));
export const options = {
  Level: [
    "Internship",
    "Fresher / Entry-level",
    "Junior",
    "Mid-level",
    "Senior",
    "Lead / Managerial",
  ],
  Format: [
    "Mixed",
    "HR",
    "Behavioural",
    "Technical conceptual",
    "Resume and projects",
    "Role-specific",
    "Managerial",
  ],
  Difficulty: ["Easy", "Moderate", "Challenging"],
  Language: ["English", "Hindi", "Hinglish"],
  Minutes: ["5", "10", "15", "20"],
} as const;
export const config = z.object({
  role: z.string().trim().min(2).max(100),
  company: z.string().max(100),
  description: z.string().max(3000),
  profile,
  Level: z.enum(options.Level),
  Format: z.enum(options.Format),
  Difficulty: z.enum(options.Difficulty),
  Language: z.enum(options.Language),
  Minutes: z.enum(options.Minutes),
});
const line = z.string().trim().min(1).max(500);
export const promptTurn = z.object({
  topic: line,
  question: line,
  plan: z.array(line).min(1).max(6),
});
export const history = z
  .array(promptTurn.extend({ answer: z.string().trim().min(1).max(5000) }))
  .max(20);
export const report = z.object({
  summary: line,
  scores: z
    .array(
      z.object({
        category: line,
        score: z.number().int().min(0).max(100),
        reason: line,
      }),
    )
    .min(3)
    .max(8),
  reviews: z
    .array(
      z.object({
        rating: z.enum(["Strong", "Developing", "Needs work"]),
        quote: line,
        strength: line,
        gap: line,
        better: z.string().min(1).max(1500),
        practice: line,
      }),
    )
    .min(1)
    .max(20),
});
export type Config = z.infer<typeof config>;
export type Turn = z.infer<typeof promptTurn>;
export type History = z.infer<typeof history>;
export type Report = z.infer<typeof report>;
export function total(r: Report) {
  return Math.round(
    r.scores.reduce((n, s) => n + s.score, 0) / r.scores.length,
  );
}
