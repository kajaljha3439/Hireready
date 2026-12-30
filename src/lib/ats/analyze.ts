/**
 * Step 5 — ATS checker.
 *
 * Runs entirely in the browser (no AI, no network), so the score updates live
 * while you type. It mimics what real Applicant Tracking Systems do:
 *   1. keyword match against the job description (biggest weight)
 *   2. are the standard sections present?
 *   3. are bullet points strong (action verb + measurable result)?
 *   4. is the length / readability reasonable?
 */
import type { Resume } from "../resume/schema";
import { allBullets, resumeToText, visible } from "../resume/text";
import { ACTION_VERBS, SKILLS, STOPWORDS, WEAK_OPENERS } from "./dictionary";

export type Keyword = { term: string; weight: 1 | 2; matched: boolean; kind: "skill" | "keyword" };
export type Check = { label: string; ok: boolean; tip?: string };
export type Suggestion = { severity: "high" | "medium" | "low"; text: string };

export type AtsResult = {
  score: number; // 0-100
  hasJd: boolean;
  breakdown: { name: string; score: number; max: number }[];
  keywords: Keyword[];
  sections: Check[];
  bullets: { text: string; strongVerb: boolean; hasNumber: boolean; words: number }[];
  wordCount: number;
  suggestions: Suggestion[];
};

/** Lower-case, keep characters that matter in tech names (c++, c#, next.js, ci/cd). */
export function normalize(s: string): string {
  return ` ${s
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, " ")
    .replace(/\s+/g, " ")} `;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whole-word match that also works for terms like "c++" or "next.js". */
export function containsTerm(normText: string, term: string): boolean {
  return new RegExp(`(?<![a-z0-9])${escapeRe(term)}(?![a-z0-9+#])`).test(normText);
}

const hasSkill = (normText: string, canonical: string) => [canonical, ...(SKILLS[canonical] ?? [])].some((t) => containsTerm(normText, t));

/** Short, ambiguous aliases are only trusted in the resume, never used to detect skills in the JD. */
const SAFE_FOR_JD = (alias: string) => alias.length > 2 && !["next", "node", "rest", "lead", "led", "os", "shell", "spring", "mongo"].includes(alias);

const AMBIGUOUS = new Set(["go", "c"]);

/** Pull the keywords out of a job description. */
export function extractKeywords(jd: string): { term: string; weight: 1 | 2; kind: "skill" | "keyword" }[] {
  const norm = normalize(jd);
  const sentences = jd.toLowerCase().split(/[\n.;!?]+/);
  const requiredIn = (terms: string[]) =>
    sentences.some((s) => /\b(must|required|requirement|mandatory|need|strong|essential)\b/.test(s) && terms.some((t) => containsTerm(normalize(s), t)));

  const out: { term: string; weight: 1 | 2; kind: "skill" | "keyword" }[] = [];
  const seen = new Set<string>();

  for (const [canonical, aliases] of Object.entries(SKILLS)) {
    // "go" and "c" are ordinary English words — only trust their unambiguous aliases in a JD.
    const terms = [...(AMBIGUOUS.has(canonical) ? [] : [canonical]), ...aliases.filter(SAFE_FOR_JD)];
    if (terms.some((t) => containsTerm(norm, t))) {
      out.push({ term: canonical, weight: requiredIn(terms) ? 2 : 1, kind: "skill" });
      [canonical, ...aliases].forEach((t) => seen.add(t));
    }
  }

  // Extra keywords: meaningful words the JD repeats that aren't in the dictionary.
  const counts = new Map<string, number>();
  for (const w of norm.split(" ")) {
    const word = w.replace(/^[./-]+|[./-]+$/g, "");
    if (word.length < 4 || STOPWORDS.has(word) || seen.has(word) || /^\d+$/.test(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .forEach(([term]) => out.push({ term, weight: 1, kind: "keyword" }));

  return out;
}

const NUMBER_RE = /\d|%|\b(one|two|three|four|five|ten|hundred|thousand|lakh|crore)\b/i;

export function analyzeBullet(text: string) {
  const first =
    text
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z]/g, "") ?? "";
  return { text, strongVerb: ACTION_VERBS.has(first), hasNumber: NUMBER_RE.test(text), words: text.trim().split(/\s+/).filter(Boolean).length };
}

export const isWeakOpener = (text: string) => WEAK_OPENERS.some(([re]) => re.test(text.trim()));

export function analyzeResume(resume: Resume, jd = ""): AtsResult {
  const text = resumeToText(resume);
  const norm = normalize(text);
  const v = visible(resume);
  const b = resume.basics;
  const hasJd = jd.trim().length > 30;
  const suggestions: Suggestion[] = [];

  // 1. Keywords (50 points) ------------------------------------------------
  const keywords: Keyword[] = hasJd
    ? extractKeywords(jd).map((k) => ({ ...k, matched: k.kind === "skill" ? hasSkill(norm, k.term) : containsTerm(norm, k.term) }))
    : [];
  const totalW = keywords.reduce((s, k) => s + k.weight, 0);
  const gotW = keywords.filter((k) => k.matched).reduce((s, k) => s + k.weight, 0);
  const keywordScore = totalW ? (gotW / totalW) * 50 : 0;
  const missingRequired = keywords.filter((k) => !k.matched && k.weight === 2);
  const missingOther = keywords.filter((k) => !k.matched && k.weight === 1);
  if (missingRequired.length)
    suggestions.push({ severity: "high", text: `Add the required keywords if you genuinely have them: ${missingRequired.map((k) => k.term).join(", ")}.` });
  if (missingOther.length)
    suggestions.push({
      severity: "medium",
      text: `Also mentioned in the job description: ${missingOther
        .slice(0, 8)
        .map((k) => k.term)
        .join(", ")}.`,
    });

  // 2. Sections (15 points) -------------------------------------------------
  const sections: Check[] = [
    { label: "Contact: email & phone", ok: !!b.email.trim() && !!b.phone.trim(), tip: "Add both an email and a phone number." },
    { label: "Professional summary", ok: v.summary.trim().split(/\s+/).length >= 12, tip: "Write a 2–3 line summary with your role and top skills." },
    { label: "Experience or projects", ok: v.experience.length + v.projects.length > 0, tip: "Add at least one experience or project." },
    { label: "Education", ok: v.education.length > 0, tip: "Add your degree and college." },
    { label: "Skills section", ok: v.skills.some((s) => s.items.trim()), tip: "Add a skills section — ATS parsers look for it." },
    { label: "LinkedIn / GitHub link", ok: b.links.some((l) => l.url.trim()), tip: "Add your GitHub or LinkedIn link." },
  ];
  const sectionScore = (sections.filter((s) => s.ok).length / sections.length) * 15;
  sections.filter((s) => !s.ok).forEach((s) => suggestions.push({ severity: s.label.startsWith("Contact") ? "high" : "medium", text: s.tip! }));

  // 3. Bullet quality (20 points) ----------------------------------------------
  const bullets = allBullets(resume).map(analyzeBullet);
  let bulletScore = 0;
  if (bullets.length) {
    const verbShare = bullets.filter((x) => x.strongVerb).length / bullets.length;
    const numShare = bullets.filter((x) => x.hasNumber).length / bullets.length;
    const goodLen = bullets.filter((x) => x.words >= 8 && x.words <= 32).length / bullets.length;
    bulletScore = verbShare * 9 + numShare * 7 + goodLen * 4;
    const weak = bullets.filter((x) => !x.strongVerb);
    if (weak.length)
      suggestions.push({
        severity: "high",
        text: `${weak.length} bullet${weak.length > 1 ? "s" : ""} don't start with a strong action verb (e.g. “${weak[0].text.slice(0, 40)}…”). Use ✨ Improve.`,
      });
    const noNum = bullets.filter((x) => !x.hasNumber).length;
    if (noNum)
      suggestions.push({ severity: "medium", text: `${noNum} bullet${noNum > 1 ? "s have" : " has"} no numbers. Add results: users, %, time saved, rank.` });
    const tooLong = bullets.filter((x) => x.words > 32).length;
    if (tooLong)
      suggestions.push({ severity: "low", text: `${tooLong} bullet${tooLong > 1 ? "s are" : " is"} longer than 32 words — keep each to 1–2 lines.` });
  } else {
    suggestions.push({ severity: "high", text: "Add bullet points describing what you built and the result." });
  }

  // 4. Length & readability (15 points) -----------------------------------------
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  let lengthScore = 15;
  if (wordCount < 200) {
    lengthScore = (wordCount / 200) * 15;
    suggestions.push({ severity: "medium", text: `Your resume is short (${wordCount} words). Aim for 300–700 words on one page.` });
  } else if (wordCount > 900) {
    lengthScore = 8;
    suggestions.push({ severity: "medium", text: `Your resume is long (${wordCount} words). For a fresher, one page (≤ 700 words) is best.` });
  }
  if (/[│▪►★✓✔➤●■◆]/.test(text)) {
    lengthScore -= 3;
    suggestions.push({ severity: "low", text: "Avoid special symbols — some ATS parsers turn them into garbage characters." });
  }
  lengthScore = Math.max(0, lengthScore);

  const breakdown = [
    ...(hasJd ? [{ name: "Keyword match", score: keywordScore, max: 50 }] : []),
    { name: "Sections", score: sectionScore, max: 15 },
    { name: "Bullet quality", score: bulletScore, max: 20 },
    { name: "Length & format", score: lengthScore, max: 15 },
  ];
  const got = breakdown.reduce((s, x) => s + x.score, 0);
  const max = breakdown.reduce((s, x) => s + x.max, 0);
  if (!hasJd) suggestions.unshift({ severity: "low", text: "Paste a job description to get your keyword match score for that job." });

  const order = { high: 0, medium: 1, low: 2 };
  return {
    score: Math.round((got / max) * 100),
    hasJd,
    breakdown: breakdown.map((x) => ({ ...x, score: Math.round(x.score * 10) / 10 })),
    keywords: keywords.sort((a, b) => Number(a.matched) - Number(b.matched) || b.weight - a.weight),
    sections,
    bullets,
    wordCount,
    suggestions: suggestions.sort((a, b) => order[a.severity] - order[b.severity]),
  };
}
