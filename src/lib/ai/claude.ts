/**
 * Step 6 — AI features powered by Claude (server-side only, the key never
 * reaches the browser).
 *
 * Credentials: run `ant auth login`, or set ANTHROPIC_API_KEY in .env.local.
 * When none are configured, or a call fails, every function falls back to
 * the local rule-based version so the app always works.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { rewriteBulletLocally } from "./heuristic";

const MODEL = "claude-opus-5-6";
// If the model declines a request, the API re-runs it on a fallback model inside the same call.
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

export function claudeEnabled(): boolean {
  if (process.env.AI_MODE === "local") return false;
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE || process.env.AI_MODE === "claude");
}

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic({ maxRetries: 2, timeout: 60_000 }));

// ---------------------------------------------------------------------------
// Bullet rewriting
// ---------------------------------------------------------------------------
const RewriteSchema = z.object({
  suggestions: z.array(z.string()).describe("Exactly 3 rewritten versions of the bullet point"),
});

const REWRITE_SYSTEM = `You rewrite resume bullet points for students and freshers applying to tech jobs.

Rules for every rewrite:
- Start with a strong past-tense action verb (Built, Developed, Optimized, Led…).
- Say what was done, with which technology, and the result or impact.
- One line, at most 25 words, no trailing full stop, no first person ("I", "my").
- NEVER invent facts, numbers, users or percentages. If a metric would help but is unknown, write a placeholder in square brackets, e.g. "[X]%" or "[N]+ users", so the student fills in the real value.
- Keep the meaning of the original; only improve wording and structure.
- Return exactly 3 different versions.`;

export type RewriteResult = { suggestions: string[]; source: "claude" | "local"; note?: string };

export async function rewriteBullet(bullet: string, context: { role?: string; jobDescription?: string }): Promise<RewriteResult> {
  const local = (note?: string): RewriteResult => ({ suggestions: rewriteBulletLocally(bullet), source: "local", note });
  if (!claudeEnabled()) return local();

  const userText = [
    `Bullet point: ${bullet}`,
    context.role ? `Role / project: ${context.role}` : "",
    context.jobDescription ? `Target job description (match its keywords where truthful):\n${context.jobDescription.slice(0, 4000)}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const response = await getClient().beta.messages.parse({
      ...FALLBACK,
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: "low", format: betaZodOutputFormat(RewriteSchema) },
      system: REWRITE_SYSTEM,
      messages: [{ role: "user", content: userText }],
    });
    if (response.stop_reason !== "end_turn" || !response.parsed_output) return local(`AI unavailable (${response.stop_reason}) — showing offline suggestions`);
    const suggestions = response.parsed_output.suggestions
      .map((s) => s.trim().replace(/\.$/, ""))
      .filter(Boolean)
      .slice(0, 3);
    return suggestions.length ? { suggestions, source: "claude" } : local();
  } catch (error) {
    return local(describeError(error));
  }
}

// ---------------------------------------------------------------------------
// Deep review of the resume against a job description
// ---------------------------------------------------------------------------
const ReviewSchema = z.object({
  verdict: z.string().describe("2-3 sentence overall assessment of fit for this job"),
  strengths: z.array(z.string()).describe("3-5 things that match the job well"),
  gaps: z.array(z.string()).describe("3-5 missing skills or weak areas, most important first"),
  tailoredSummary: z.string().describe("A rewritten 2-3 line professional summary tailored to this job, using only facts from the resume"),
  bulletFixes: z
    .array(z.object({ original: z.string(), improved: z.string() }))
    .describe("Up to 4 of the weakest bullets, each with an improved version; use [placeholders] for unknown metrics"),
});
export type Review = z.infer<typeof ReviewSchema>;

const REVIEW_SYSTEM = `You are an experienced technical recruiter in India reviewing a student's resume against a specific job description.
Be honest, specific and encouraging. Base everything only on what the resume actually says — never assume skills or invent achievements. Use [placeholders] for metrics the student must fill in.`;

export async function reviewResume(resumeText: string, jobDescription: string): Promise<{ review: Review | null; source: "claude" | "none"; note?: string }> {
  if (!claudeEnabled()) return { review: null, source: "none", note: "AI review needs Claude credentials — see README (the local ATS score still works)." };
  try {
    const response = await getClient().beta.messages.parse({
      ...FALLBACK,
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "medium", format: betaZodOutputFormat(ReviewSchema) },
      system: REVIEW_SYSTEM,
      messages: [
        {
          role: "user",
          content: `<resume>\n${resumeText.slice(0, 15000)}\n</resume>\n\n<job_description>\n${jobDescription.slice(0, 8000)}\n</job_description>\n\nReview this resume for this job.`,
        },
      ],
    });
    if (response.stop_reason !== "end_turn" || !response.parsed_output)
      return { review: null, source: "none", note: `AI review unavailable (${response.stop_reason}). Try again.` };
    return { review: response.parsed_output, source: "claude" };
  } catch (error) {
    return { review: null, source: "none", note: describeError(error) };
  }
}

function describeError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return "Claude credentials are invalid — showing offline suggestions";
  if (error instanceof Anthropic.RateLimitError) return "AI is busy (rate limit) — showing offline suggestions";
  if (error instanceof Anthropic.APIError) return `AI error ${error.status ?? ""} — showing offline suggestions`;
  if (error instanceof SyntaxError) return "AI returned an unreadable answer — showing offline suggestions";
  console.error("Claude call failed:", error);
  return "Could not reach the AI — showing offline suggestions";
}
