"use client";
/**
 * Step 5 UI — paste a job description, see the ATS score update live,
 * add missing keywords in one click, and get an AI deep review.
 */
import { useState } from "react";
import type { AtsResult } from "@/lib/ats/analyze";
import { newId, type Resume } from "@/lib/resume/schema";
import { SAMPLE_JD } from "@/lib/resume/sample";
import { toast } from "../ui/feedback";

type Review = { verdict: string; strengths: string[]; gaps: string[]; tailoredSummary: string; bulletFixes: { original: string; improved: string }[] };

export function ScoreRing({ score, size = 96 }: { score: number; size?: number }) {
  const r = 42,
    c = 2 * Math.PI * r;
  const color = score >= 75 ? "#059669" : score >= 50 ? "#d97706" : "#dc2626";
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="-rotate-90" width={size} height={size} aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className="stroke-slate-200 dark:stroke-slate-700" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          stroke={color}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          style={{ transition: "stroke-dashoffset .6s ease, stroke .3s" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        {size < 60 ? (
          // small badge (editor top bar): just the number, scaled to fit inside the ring
          <span className="font-bold tabular-nums" style={{ color, fontSize: size * 0.36 }}>
            {score}
          </span>
        ) : (
          <div className="text-center leading-none">
            <div className="text-2xl font-bold" style={{ color }}>
              {score}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500">/ 100</div>
          </div>
        )}
      </div>
    </div>
  );
}

const SEV = {
  high: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  low: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

export function AtsPanel({
  resume,
  result,
  jd,
  setJd,
  onChange,
}: {
  resume: Resume;
  result: AtsResult;
  jd: string;
  setJd: (v: string) => void;
  onChange: (next: Resume, key?: string) => void;
}) {
  const [review, setReview] = useState<{ loading: boolean; data?: Review | null; note?: string }>({ loading: false });

  const addSkill = (term: string) => {
    const next = structuredClone(resume);
    const group = next.skills.find((s) => /other|additional/i.test(s.name)) ?? next.skills[next.skills.length - 1];
    if (group) group.items = group.items.trim() ? `${group.items.replace(/,\s*$/, "")}, ${term}` : term;
    else next.skills.push({ id: newId(), name: "Skills", items: term });
    next.hidden = next.hidden.filter((h) => h !== "skills");
    onChange(next);
    toast(`Added “${term}” to ${group?.name || "Skills"}`, "success");
  };

  const runReview = async () => {
    setReview({ loading: true });
    try {
      const res = await fetch("/api/ai/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jobDescription: jd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setReview({ loading: false, data: data.review, note: data.note });
    } catch (e) {
      setReview({ loading: false, data: null, note: (e as Error).message });
    }
  };

  const applySummary = (text: string) => {
    onChange({ ...resume, basics: { ...resume.basics, summary: text } });
    toast("Summary updated");
  };
  const applyBulletFix = (original: string, improved: string) => {
    const next = structuredClone(resume);
    for (const list of [...next.experience.map((e) => e.bullets), ...next.projects.map((p) => p.bullets)]) {
      const i = list.findIndex((b) => b.trim() === original.trim());
      if (i >= 0) {
        list[i] = improved;
        break;
      }
    }
    onChange(next);
    toast("Bullet point updated");
  };

  const matched = result.keywords.filter((k) => k.matched);
  const missing = result.keywords.filter((k) => !k.matched);

  return (
    <div className="space-y-5">
      <section>
        <div className="mb-1 flex items-center justify-between">
          <label htmlFor="jd" className="font-semibold">
            Job description
          </label>
          <button type="button" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400" onClick={() => setJd(SAMPLE_JD)}>
            Use a sample JD
          </button>
        </div>
        <textarea
          id="jd"
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          rows={6}
          maxLength={8000}
          placeholder="Paste the job posting here (from LinkedIn, Naukri, the company site…)"
          className="input"
        />
      </section>

      <section className="card flex items-center gap-4 p-4">
        <ScoreRing score={result.score} />
        <div className="flex-1 space-y-1.5">
          <div className="text-sm font-semibold">{result.hasJd ? "ATS match for this job" : "General resume score"}</div>
          {result.breakdown.map((b) => (
            <div key={b.name}>
              <div className="flex justify-between text-xs text-slate-500">
                <span>{b.name}</span>
                <span>
                  {Math.round(b.score)}/{b.max}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div className="h-full rounded-full bg-indigo-500 transition-all duration-500" style={{ width: `${(b.score / b.max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {result.hasJd && (
        <section>
          <h3 className="mb-2 font-semibold">
            Keywords{" "}
            <span className="text-sm font-normal text-slate-500">
              — {matched.length}/{result.keywords.length} found
            </span>
          </h3>
          {missing.length > 0 && (
            <>
              <p className="mb-1.5 text-xs text-slate-500">Missing — click to add to your skills (only if you really know it):</p>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {missing.map((k) => (
                  <button
                    key={k.term}
                    type="button"
                    onClick={() => addSkill(k.term)}
                    className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs text-red-700 hover:border-red-400 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                    title="Add to skills"
                  >
                    + {k.term}
                    {k.weight === 2 && <span className="ml-1 font-semibold">required</span>}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="flex flex-wrap gap-1.5">
            {matched.map((k) => (
              <span key={k.term} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                ✓ {k.term}
              </span>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="mb-2 font-semibold">How to improve</h3>
        <ul className="space-y-1.5">
          {result.suggestions.map((s, i) => (
            <li key={i} className="flex gap-2 text-sm">
              <span className={`mt-0.5 h-fit shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${SEV[s.severity]}`}>{s.severity}</span>
              <span>{s.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Checklist</h3>
        <ul className="grid grid-cols-1 gap-1 text-sm">
          {result.sections.map((s) => (
            <li key={s.label} className={s.ok ? "text-emerald-700 dark:text-emerald-400" : "text-slate-500"}>
              {s.ok ? "✓" : "○"} {s.label}
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-4">
        <h3 className="font-semibold">✨ AI deep review</h3>
        <p className="mb-3 text-sm text-slate-500">
          A recruiter-style review of your resume for this exact job: strengths, gaps, a tailored summary and bullet fixes.
        </p>
        <button type="button" className="btn-primary w-full" disabled={!result.hasJd || review.loading} onClick={runReview}>
          {review.loading ? "Reviewing… (≈20 s)" : result.hasJd ? "Review my resume for this job" : "Paste a job description first"}
        </button>
        {review.note && <p className="mt-2 text-sm text-amber-600">{review.note}</p>}
        {review.data && (
          <div className="mt-4 space-y-3 text-sm">
            <p className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">{review.data.verdict}</p>
            <div>
              <b className="text-emerald-700 dark:text-emerald-400">Strengths</b>
              <ul className="ml-4 list-disc">
                {review.data.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <b className="text-red-700 dark:text-red-400">Gaps</b>
              <ul className="ml-4 list-disc">
                {review.data.gaps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <b>Tailored summary</b>
              <p className="mt-1 rounded-lg border border-slate-200 p-2 dark:border-slate-700">{review.data.tailoredSummary}</p>
              <button
                type="button"
                className="mt-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                onClick={() => applySummary(review.data!.tailoredSummary)}
              >
                Use this summary
              </button>
            </div>
            {review.data.bulletFixes.length > 0 && (
              <div>
                <b>Bullet fixes</b>
                {review.data.bulletFixes.map((f, i) => (
                  <div key={i} className="mt-2 rounded-lg border border-slate-200 p-2 dark:border-slate-700">
                    <div className="text-slate-500 line-through">{f.original}</div>
                    <div>{f.improved}</div>
                    <button
                      type="button"
                      className="mt-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                      onClick={() => applyBulletFix(f.original, f.improved)}
                    >
                      Apply
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
