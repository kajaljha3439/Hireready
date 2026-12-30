"use client";
/**
 * Bullet points with live coaching and the ✨ Improve (AI rewrite) button.
 */
import { useState } from "react";
import { analyzeBullet, isWeakOpener } from "@/lib/ats/analyze";
import { AutoTextarea } from "./fields";

type Suggest = { loading: boolean; suggestions: string[]; source?: "claude" | "local"; note?: string; error?: string };

export function BulletList({
  bullets,
  onChange,
  context,
  jobDescription,
}: {
  bullets: string[];
  onChange: (bullets: string[], key?: string) => void;
  context: string;
  jobDescription: string;
}) {
  const [open, setOpen] = useState<Record<number, Suggest>>({});

  const improve = async (i: number) => {
    const bullet = bullets[i];
    if (bullet.trim().length < 3) return;
    setOpen((o) => ({ ...o, [i]: { loading: true, suggestions: [] } }));
    try {
      const res = await fetch("/api/ai/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bullet, role: context, jobDescription: jobDescription || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setOpen((o) => ({ ...o, [i]: { loading: false, ...data } }));
    } catch (e) {
      setOpen((o) => ({ ...o, [i]: { loading: false, suggestions: [], error: (e as Error).message } }));
    }
  };

  const close = (i: number) =>
    setOpen((o) => {
      const next = { ...o };
      delete next[i];
      return next;
    });
  const setBullet = (i: number, text: string) =>
    onChange(
      bullets.map((b, j) => (j === i ? text : b)),
      `bullet-${context}-${i}`,
    );

  return (
    <div className="space-y-2">
      <span className="label">Bullet points</span>
      {bullets.map((b, i) => {
        const a = analyzeBullet(b);
        const weak = b.trim().length > 0 && (!a.strongVerb || isWeakOpener(b));
        const hint = !b.trim()
          ? ""
          : weak
            ? "Start with a strong action verb"
            : !a.hasNumber
              ? "Add a number or result"
              : a.words > 32
                ? "Too long — keep it to 1–2 lines"
                : "";
        const s = open[i];
        return (
          <div
            key={i}
            className={`rounded-lg border-l-4 pl-2 ${!b.trim() ? "border-transparent" : weak ? "border-amber-400" : hint ? "border-sky-400" : "border-emerald-400"}`}
          >
            <div className="flex items-start gap-1.5">
              <AutoTextarea
                value={b}
                onChange={(v) => setBullet(i, v)}
                placeholder="e.g. Built a React dashboard used by 50+ sales staff"
                aria-label={`Bullet ${i + 1}`}
                maxLength={600}
              />
              <button
                type="button"
                onClick={() => improve(i)}
                disabled={b.trim().length < 3 || s?.loading}
                className="btn-ghost shrink-0 px-2 py-1.5 text-xs"
                title="Rewrite with AI"
              >
                {s?.loading ? "…" : "✨ Improve"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(bullets.filter((_, j) => j !== i));
                  close(i);
                }}
                className="btn-icon shrink-0 text-xs"
                title="Delete bullet"
                aria-label="Delete bullet"
              >
                ✕
              </button>
            </div>
            {hint && <p className={`mt-0.5 text-xs ${weak ? "text-amber-600 dark:text-amber-400" : "text-sky-600 dark:text-sky-400"}`}>{hint}</p>}
            {s && !s.loading && (
              <div className="mt-2 rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 dark:border-indigo-900 dark:bg-indigo-950/40">
                {s.error ? (
                  <p className="text-xs text-red-600">{s.error}</p>
                ) : (
                  <>
                    <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                      <span>{s.source === "claude" ? "✨ AI suggestions (Claude)" : "⚡ Offline suggestions"} — click one to use it</span>
                      <button type="button" onClick={() => close(i)} className="hover:text-slate-800 dark:hover:text-slate-200">
                        Close
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {s.suggestions.map((sug, k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => {
                            setBullet(i, sug);
                            close(i);
                          }}
                          className="block w-full rounded-md border border-transparent bg-white px-2.5 py-1.5 text-left text-sm hover:border-indigo-400 dark:bg-slate-900"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                    {s.suggestions.some((x) => /\[[^\]]+\]/.test(x)) && (
                      <p className="mt-1.5 text-xs text-slate-500">Replace the [brackets] with your real numbers — never invent results.</p>
                    )}
                    {s.note && <p className="mt-1 text-xs text-amber-600">{s.note}</p>}
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
      <button type="button" onClick={() => onChange([...bullets, ""])} className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
        + Add bullet
      </button>
    </div>
  );
}
