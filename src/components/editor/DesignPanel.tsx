"use client";
import { TEMPLATES, type Resume } from "@/lib/resume/schema";
import { ResumeDocument, TEMPLATE_INFO } from "../templates/Templates";

const ACCENTS = ["#4f46e5", "#0f766e", "#b91c1c", "#1d4ed8", "#7c3aed", "#c2410c", "#334155", "#0e7490"];
const THUMB_SCALE = 0.2;

export function DesignPanel({ resume, onChange }: { resume: Resume; onChange: (next: Resume, key?: string) => void }) {
  const setDesign = (patch: Partial<Resume["design"]>, key?: string) => onChange({ ...resume, design: { ...resume.design, ...patch } }, key);
  return (
    <div className="space-y-5">
      <section>
        <h3 className="mb-2 font-semibold">Template</h3>
        <div className="grid grid-cols-2 gap-3">
          {TEMPLATES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setDesign({ template: t })}
              className={`group overflow-hidden rounded-xl border-2 text-left transition ${resume.design.template === t ? "border-indigo-500 ring-2 ring-indigo-500/30" : "border-slate-200 hover:border-indigo-300 dark:border-slate-700"}`}
              aria-pressed={resume.design.template === t}
            >
              {/* live miniature of YOUR resume in this template */}
              <div className="relative h-[168px] overflow-hidden bg-slate-100 dark:bg-slate-800" aria-hidden>
                <div
                  className="pointer-events-none absolute top-2 left-1/2 origin-top"
                  style={{ transform: `translateX(-50%) scale(${THUMB_SCALE})`, width: "210mm" }}
                >
                  <ResumeDocument resume={{ ...resume, design: { ...resume.design, template: t } }} />
                </div>
              </div>
              <div className="p-2">
                <div className="text-sm font-semibold">{TEMPLATE_INFO[t].name}</div>
                <div className="text-xs text-slate-500">{TEMPLATE_INFO[t].description}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Accent colour</h3>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENTS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setDesign({ accent: c })}
              className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-white dark:ring-offset-slate-900 ${resume.design.accent === c ? "ring-2 ring-slate-900 dark:ring-white" : ""}`}
              style={{ background: c }}
              aria-label={`Accent ${c}`}
            />
          ))}
          <label className="ml-1 flex items-center gap-1 text-xs text-slate-500">
            Custom{" "}
            <input
              type="color"
              value={resume.design.accent}
              onChange={(e) => setDesign({ accent: e.target.value }, "accent")}
              className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent"
            />
          </label>
        </div>
      </section>

      <section>
        <h3 className="mb-2 font-semibold">Text size — {Math.round(resume.design.fontScale * 100)}%</h3>
        <input
          type="range"
          min={0.8}
          max={1.2}
          step={0.02}
          value={resume.design.fontScale}
          onChange={(e) => setDesign({ fontScale: Number(e.target.value) }, "font")}
          className="w-full accent-indigo-600"
          aria-label="Text size"
        />
        <p className="mt-1 text-xs text-slate-500">Tip: if your resume spills onto page 2, try 90% or the Compact template.</p>
      </section>
    </div>
  );
}
