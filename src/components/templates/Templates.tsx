/**
 * Step 3 — resume templates. Each is a React component rendering the same
 * Resume JSON onto an A4 page. Plain text + simple layout = ATS-friendly PDFs
 * (no images of text, no tables, standard section names).
 */
import type { CSSProperties, ReactNode } from "react";
import { SECTION_LABELS, type Resume, type SectionKey, type TemplateId } from "@/lib/resume/schema";

type Props = { resume: Resume };

const dates = (s: string, e: string) => [s, e].filter(Boolean).join(" – ");
const contactLine = (r: Resume) => [r.basics.email, r.basics.phone, r.basics.location, ...r.basics.links.map((l) => l.url)].filter(Boolean);
const orderOf = (r: Resume) => r.sectionOrder.filter((k) => !r.hidden.includes(k));

function hasContent(r: Resume, key: SectionKey) {
  switch (key) {
    case "summary":
      return !!r.basics.summary.trim();
    case "skills":
      return r.skills.some((s) => s.items.trim());
    default:
      return r[key].length > 0;
  }
}

function Bullets({ items, className = "" }: { items: string[]; className?: string }) {
  const list = items.filter((b) => b.trim());
  if (!list.length) return null;
  return (
    <ul className={`list-disc space-y-[0.15em] pl-[1.15em] ${className}`}>
      {list.map((b, i) => (
        <li key={i}>{b}</li>
      ))}
    </ul>
  );
}

/** Section bodies are shared; each template only changes the visual frame. */
function SectionBody({ r, k, compact }: { r: Resume; k: SectionKey; compact?: boolean }) {
  const gap = compact ? "space-y-[0.45em]" : "space-y-[0.7em]";
  switch (k) {
    case "summary":
      return <p>{r.basics.summary}</p>;
    case "experience":
      return (
        <div className={gap}>
          {r.experience.map((e) => (
            <div key={e.id}>
              <div className="flex justify-between gap-4 font-semibold">
                <span>{[e.role, e.company].filter(Boolean).join(" · ")}</span>
                <span className="shrink-0 font-normal opacity-75">{dates(e.start, e.end)}</span>
              </div>
              {e.location && <div className="text-[0.92em] opacity-75">{e.location}</div>}
              <Bullets items={e.bullets} className="mt-[0.2em]" />
            </div>
          ))}
        </div>
      );
    case "projects":
      return (
        <div className={gap}>
          {r.projects.map((p) => (
            <div key={p.id}>
              <div className="flex justify-between gap-4">
                <span>
                  <b>{p.name}</b>
                  {p.tech && <span className="opacity-80"> | {p.tech}</span>}
                </span>
                {p.link && <span className="shrink-0 opacity-75">{p.link}</span>}
              </div>
              <Bullets items={p.bullets} className="mt-[0.2em]" />
            </div>
          ))}
        </div>
      );
    case "education":
      return (
        <div className={gap}>
          {r.education.map((e) => (
            <div key={e.id}>
              <div className="flex justify-between gap-4 font-semibold">
                <span>{e.degree}</span>
                <span className="shrink-0 font-normal opacity-75">{dates(e.start, e.end)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>{[e.school, e.location].filter(Boolean).join(", ")}</span>
                {e.score && <span className="shrink-0">{e.score}</span>}
              </div>
            </div>
          ))}
        </div>
      );
    case "skills":
      return (
        <div className="space-y-[0.15em]">
          {r.skills
            .filter((s) => s.items.trim())
            .map((s) => (
              <div key={s.id}>
                {s.name && <b>{s.name}: </b>}
                {s.items}
              </div>
            ))}
        </div>
      );
    case "achievements":
    case "certifications":
      return <Bullets items={r[k].map((a) => a.text)} />;
  }
}

function Page({ r, children, className = "", style }: { r: Resume; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={`resume-page min-h-[297mm] w-[210mm] bg-white leading-[1.38] text-[#1f2937] ${className}`}
      style={{ fontSize: `${10.5 * r.design.fontScale}pt`, ["--accent" as string]: r.design.accent, ...style }}
    >
      {children}
    </div>
  );
}

function Classic({ resume: r }: Props) {
  return (
    <Page r={r} className="px-[16mm] py-[14mm] font-serif">
      <header className="mb-[0.9em] text-center">
        <h1 className="text-[2.1em] font-bold tracking-wide">{r.basics.name || "Your Name"}</h1>
        {r.basics.title && <div className="mt-[0.1em] text-[1.05em]">{r.basics.title}</div>}
        <div className="mt-[0.3em] text-[0.92em]">{contactLine(r).join("  |  ")}</div>
      </header>
      {orderOf(r)
        .filter((k) => hasContent(r, k))
        .map((k) => (
          <section key={k} className="mb-[0.85em]">
            <h2 className="mb-[0.35em] border-b border-[#374151] pb-[0.05em] text-[1.02em] font-bold tracking-wider uppercase">{SECTION_LABELS[k]}</h2>
            <SectionBody r={r} k={k} />
          </section>
        ))}
    </Page>
  );
}

function Modern({ resume: r }: Props) {
  return (
    <Page r={r} className="font-sans">
      <header className="px-[15mm] pt-[13mm] pb-[6mm]" style={{ borderTop: "6px solid var(--accent)" }}>
        <h1 className="text-[2.3em] leading-tight font-extrabold" style={{ color: "var(--accent)" }}>
          {r.basics.name || "Your Name"}
        </h1>
        {r.basics.title && <div className="mt-[0.1em] text-[1.1em] font-medium">{r.basics.title}</div>}
        <div className="mt-[0.45em] flex flex-wrap gap-x-[1.2em] gap-y-[0.1em] text-[0.92em] opacity-90">
          {contactLine(r).map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
      </header>
      <div className="px-[15mm] pb-[12mm]">
        {orderOf(r)
          .filter((k) => hasContent(r, k))
          .map((k) => (
            <section key={k} className="mb-[0.9em]">
              <h2 className="mb-[0.35em] flex items-center gap-[0.5em] text-[1.05em] font-bold tracking-[0.08em] uppercase" style={{ color: "var(--accent)" }}>
                {SECTION_LABELS[k]}
                <span className="h-px flex-1" style={{ background: "var(--accent)", opacity: 0.35 }} />
              </h2>
              <SectionBody r={r} k={k} />
            </section>
          ))}
      </div>
    </Page>
  );
}

function Minimal({ resume: r }: Props) {
  return (
    <Page r={r} className="px-[18mm] py-[16mm] font-sans">
      <header className="mb-[1.2em]">
        <h1 className="text-[2em] font-light tracking-tight">{r.basics.name || "Your Name"}</h1>
        {r.basics.title && <div className="text-[1.02em] opacity-70">{r.basics.title}</div>}
        <div className="mt-[0.4em] text-[0.9em] opacity-80">{contactLine(r).join(" · ")}</div>
      </header>
      {orderOf(r)
        .filter((k) => hasContent(r, k))
        .map((k) => (
          <section key={k} className="mb-[0.95em] grid grid-cols-[28mm_1fr] gap-[5mm]">
            <h2 className="pt-[0.15em] text-[0.85em] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--accent)" }}>
              {SECTION_LABELS[k]}
            </h2>
            <div>
              <SectionBody r={r} k={k} />
            </div>
          </section>
        ))}
    </Page>
  );
}

function Compact({ resume: r }: Props) {
  return (
    <Page r={r} className="px-[12mm] py-[10mm] font-sans" style={{ fontSize: `${9.6 * r.design.fontScale}pt` }}>
      <header className="mb-[0.6em] flex items-end justify-between gap-4 border-b-2 pb-[0.4em]" style={{ borderColor: "var(--accent)" }}>
        <div>
          <h1 className="text-[1.9em] leading-none font-bold">{r.basics.name || "Your Name"}</h1>
          {r.basics.title && (
            <div className="mt-[0.25em] font-medium" style={{ color: "var(--accent)" }}>
              {r.basics.title}
            </div>
          )}
        </div>
        <div className="text-right text-[0.9em] leading-snug">
          {contactLine(r).map((c) => (
            <div key={c}>{c}</div>
          ))}
        </div>
      </header>
      {orderOf(r)
        .filter((k) => hasContent(r, k))
        .map((k) => (
          <section key={k} className="mb-[0.6em]">
            <h2 className="mb-[0.2em] text-[1em] font-bold tracking-wide uppercase" style={{ color: "var(--accent)" }}>
              {SECTION_LABELS[k]}
            </h2>
            <SectionBody r={r} k={k} compact />
          </section>
        ))}
    </Page>
  );
}

export const TEMPLATE_INFO: Record<TemplateId, { name: string; description: string }> = {
  classic: { name: "Classic", description: "Serif, centred header — safe for any company" },
  modern: { name: "Modern", description: "Accent colour and bold headings" },
  minimal: { name: "Minimal", description: "Lots of white space, side labels" },
  compact: { name: "Compact", description: "Fits more on one page" },
};

const MAP: Record<TemplateId, (p: Props) => React.JSX.Element> = { classic: Classic, modern: Modern, minimal: Minimal, compact: Compact };

export function ResumeDocument({ resume }: Props) {
  const T = MAP[resume.design.template] ?? Classic;
  return <T resume={resume} />;
}
