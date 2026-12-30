"use client";
/** Landing-page demo: type a bullet point, see the live check and offline rewrites instantly (no server, no AI cost). */
import Link from "next/link";
import { useState } from "react";
import { rewriteBulletLocally } from "@/lib/ai/heuristic";
import { analyzeBullet, isWeakOpener } from "@/lib/ats/analyze";

const PRESETS = ["Made a website for my college fest", "Worked on fixing bugs in the REST API", "Responsible for social media of the coding club"];

/** Show [placeholders] as highlighted chips so it's obvious what the user must fill in. */
function Highlight({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[^\]]+\])/g).map((part, i) =>
        part.startsWith("[") ? (
          <mark key={i} className="rounded bg-amber-100 px-1 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function BulletDemo() {
  const [text, setText] = useState(PRESETS[0]);
  const a = analyzeBullet(text);
  const weak = isWeakOpener(text) || (!!text.trim() && !a.strongVerb);
  const checks = [
    { ok: !weak, label: "Starts with a strong action verb" },
    { ok: a.hasNumber, label: "Shows a measurable result" },
    { ok: a.words >= 8 && a.words <= 28, label: "8–28 words long" },
  ];
  const passed = checks.filter((c) => c.ok).length;
  const rewrites = text.trim() ? rewriteBulletLocally(text) : [];

  return (
    <div className="card overflow-hidden shadow-xl shadow-slate-900/5">
      <div className="grid md:grid-cols-2">
        <div className="border-b border-slate-200 p-5 md:border-r md:border-b-0 dark:border-slate-800">
          <label htmlFor="demo-bullet" className="label">
            Your bullet point
          </label>
          <textarea
            id="demo-bullet"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            maxLength={300}
            className="input resize-none text-base"
            placeholder="e.g. Made a website for my college fest"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setText(p)}
                className={`rounded-full border px-2.5 py-1 text-xs transition ${p === text ? "border-indigo-400 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : "border-slate-200 text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:text-slate-400"}`}
              >
                {p.split(" ").slice(0, 4).join(" ")}…
              </button>
            ))}
          </div>
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium">Recruiter check</span>
              <span className={`font-semibold ${passed === 3 ? "text-emerald-600" : passed === 2 ? "text-amber-600" : "text-red-600"}`}>{passed}/3</span>
            </div>
            <ul className="space-y-1.5 text-sm">
              {checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2">
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold text-white transition ${c.ok ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"}`}
                  >
                    {c.ok ? "✓" : "·"}
                  </span>
                  <span className={c.ok ? "" : "text-slate-500"}>{c.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="bg-slate-50 p-5 dark:bg-slate-950/40">
          <p className="label">✨ Suggested rewrites</p>
          {rewrites.length ? (
            <ol className="space-y-2">
              {rewrites.map((r, i) => (
                <li
                  key={r}
                  className="animate-fade-up rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <Highlight text={r} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">Type a bullet point to see suggestions.</p>
          )}
          <p className="mt-3 text-xs text-slate-500">
            <mark className="rounded bg-amber-100 px-1 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">[highlighted]</mark> parts are for your real
            numbers — HireReady never makes up results.
          </p>
          <Link href="/editor/demo" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            Fix your whole resume →
          </Link>
        </div>
      </div>
    </div>
  );
}
