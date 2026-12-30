import Link from "next/link";
import { Suspense } from "react";
import { ScoreRing } from "@/components/editor/AtsPanel";
import { BulletDemo } from "@/components/landing/BulletDemo";
import { ResumeThumb } from "@/components/ResumeThumb";
import { TEMPLATE_INFO } from "@/components/templates/Templates";
import { ThemeToggle } from "@/components/ThemeToggle";
import { analyzeResume } from "@/lib/ats/analyze";
import { getCurrentUser } from "@/lib/auth/dal";
import { SAMPLE_JD, sampleResume } from "@/lib/resume/sample";
import { TEMPLATES } from "@/lib/resume/schema";

const FEATURES = [
  {
    icon: "🎯",
    title: "Live ATS score",
    text: "Paste any job description and watch your match score update as you type: keywords, sections, bullet quality and length.",
  },
  { icon: "✨", title: "AI bullet rewriter", text: "Turn weak lines into strong, specific ones. The AI never invents numbers; you fill in the real ones." },
  {
    icon: "🧲",
    title: "Missing keywords",
    text: "See exactly which required skills the job asks for that your resume doesn't mention, and add them in one click.",
  },
  { icon: "🎨", title: "4 ATS-safe templates", text: "Real text PDFs that parsing software can read: no images of text, no tables, standard section names." },
  { icon: "🖱️", title: "Drag-and-drop editor", text: "Reorder sections and items, hide sections, undo and redo every change, and see a live A4 preview." },
  { icon: "🕘", title: "Versions & autosave", text: "Every change saves automatically. Keep a tailored copy for each company and restore any version." },
];

const STEPS = [
  ["Write or start from the sample", "Fill in the guided form. The preview updates instantly."],
  ["Paste the job description", "Get your ATS score and the keywords you're missing."],
  ["Improve with AI", "Rewrite weak bullets and get a recruiter-style review."],
  ["Download the PDF", "One click, one page, ready to apply."],
];

const FAQ = [
  [
    "What is an ATS?",
    "An Applicant Tracking System is the software companies use to collect applications. It extracts the text from your resume and ranks it against the job description, often before a recruiter reads anything.",
  ],
  [
    "How is the score calculated?",
    "50 points for keyword match with the job description (required skills count double), 15 for standard sections, 20 for bullet quality (action verbs, numbers, length) and 15 for length and format. Every point comes with an explanation.",
  ],
  [
    "Will the AI make things up?",
    "No. It is told never to invent numbers or experience. Where a result is missing it leaves a [placeholder] for you to fill in with what really happened.",
  ],
  [
    "Is it free? Do I need an account?",
    "It's free, and you can build a full resume without signing up; it's saved in your browser. Create an account to keep several resumes, versions and tailored copies.",
  ],
  ["Can an ATS read the PDF?", "Yes. The PDF contains real, selectable text in a simple one-column layout, which is what parsing software handles best."],
];

/** The only per-user part of the landing page; streamed in so the rest is static. */
async function NavAuth() {
  const user = await getCurrentUser();
  if (user)
    return (
      <Link href="/dashboard" className="btn-primary">
        My resumes
      </Link>
    );
  return (
    <>
      <Link href="/login" className="btn-ghost hidden sm:inline-block">
        Log in
      </Link>
      <Link href="/signup" className="btn-primary">
        Sign up free
      </Link>
    </>
  );
}

function HeroPreview() {
  const resume = sampleResume();
  resume.design = { ...resume.design, template: "modern" };
  const ats = analyzeResume(resume, SAMPLE_JD);
  const missing = ats.keywords.filter((k) => !k.matched).slice(0, 4);
  return (
    <div className="relative mx-auto w-[300px]" aria-label="Preview of the HireReady editor">
      <div className="absolute -inset-10 -z-10 rounded-full bg-gradient-to-tr from-indigo-400/30 via-violet-400/20 to-sky-300/30 blur-3xl" />
      <ResumeThumb resume={resume} width={300} className="max-w-full rounded-lg shadow-2xl ring-1 shadow-indigo-900/20 ring-slate-900/5" />
      <div className="animate-float absolute top-8 -left-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur sm:-left-16 dark:border-slate-700 dark:bg-slate-900/95">
        <ScoreRing score={ats.score} size={52} />
        <div>
          <p className="text-xs text-slate-500">ATS match</p>
          <p className="text-sm font-semibold">Frontend Intern</p>
        </div>
      </div>
      <div
        className="animate-float absolute top-1/2 -right-4 w-48 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur sm:-right-20 dark:border-slate-700 dark:bg-slate-900/95"
        style={{ animationDelay: "-2s" }}
      >
        <p className="mb-1.5 text-xs font-medium text-slate-500">Missing keywords</p>
        <div className="flex flex-wrap gap-1">
          {missing.map((k) => (
            <span key={k.term} className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
              + {k.term}
            </span>
          ))}
        </div>
      </div>
      <div
        className="animate-float absolute -bottom-6 left-2 w-64 rounded-2xl border border-slate-200 bg-white/95 p-3 text-xs shadow-xl backdrop-blur sm:-left-10 dark:border-slate-700 dark:bg-slate-900/95"
        style={{ animationDelay: "-4s" }}
      >
        <p className="text-slate-400 line-through">Made a dashboard for the sales team</p>
        <p className="mt-1 font-medium">
          <span className="text-indigo-600 dark:text-indigo-400">✨</span> Built a React dashboard for the sales team, used by{" "}
          <mark className="rounded bg-amber-100 px-0.5 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">[N]</mark>+ staff
        </p>
      </div>
    </div>
  );
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-slate-600 dark:text-slate-400">{text}</p>}
    </div>
  );
}

export default function Home() {
  const sample = sampleResume();
  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="" width={28} height={28} />
            <span>
              Hire<span className="text-indigo-600">Ready</span>
            </span>
          </Link>
          <nav className="ml-6 hidden gap-5 text-sm text-slate-600 md:flex dark:text-slate-400" aria-label="Sections">
            <a href="#demo" className="hover:text-slate-900 dark:hover:text-white">
              Try it
            </a>
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white">
              Features
            </a>
            <a href="#templates" className="hover:text-slate-900 dark:hover:text-white">
              Templates
            </a>
            <a href="#faq" className="hover:text-slate-900 dark:hover:text-white">
              FAQ
            </a>
          </nav>
          <nav className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Suspense fallback={<span className="h-9 w-40" />}>
              <NavAuth />
            </Suspense>
          </nav>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="relative">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_1px_1px,rgb(148_163_184/0.3)_1px,transparent_0)] [mask-image:linear-gradient(to_bottom,black,transparent)] [background-size:22px_22px]" />
          <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 pt-14 pb-24 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
            <div className="animate-fade-up text-center lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> For students &amp; freshers · Free
              </span>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl">
                Get past the ATS. <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">Get the interview.</span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-lg text-slate-600 lg:mx-0 dark:text-slate-400">
                Many resumes are filtered out by Applicant Tracking Systems before a recruiter reads them. HireReady scores your resume against the real job,
                shows the keywords you&apos;re missing, and helps you rewrite weak points.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
                <Link href="/editor/demo" className="btn-primary px-5 py-3 text-base shadow-lg shadow-indigo-600/25">
                  Build my resume — no signup
                </Link>
                <a href="#demo" className="btn-ghost px-5 py-3 text-base">
                  Try the AI rewriter ↓
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-500 lg:justify-start">
                <li>✓ ATS-readable PDF</li>
                <li>✓ Works without an account</li>
                <li>✓ Never invents results</li>
              </ul>
            </div>
            <HeroPreview />
          </div>
        </section>

        {/* live demo */}
        <section id="demo" className="scroll-mt-20 border-y border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-5xl px-5">
            <SectionTitle
              eyebrow="Try it now"
              title="Fix a weak bullet point in seconds"
              text="Type any line from your resume. The checks and suggestions update as you type."
            />
            <div className="mt-10">
              <BulletDemo />
            </div>
          </div>
        </section>

        {/* features */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <SectionTitle eyebrow="Features" title="Everything you need to apply with confidence" />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="card group p-5 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg dark:hover:border-indigo-800"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-xl transition group-hover:scale-110 dark:bg-indigo-950">
                  {f.icon}
                </div>
                <h3 className="mt-3 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* how it works */}
        <section className="border-y border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-6xl px-5">
            <SectionTitle eyebrow="How it works" title="From blank page to ready-to-send in 4 steps" />
            <div className="relative mt-12">
              <div className="absolute top-[18px] right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-indigo-200 via-violet-300 to-indigo-200 lg:block dark:from-indigo-900 dark:via-violet-800 dark:to-indigo-900" />
              <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map(([t, d], i) => (
                  <li key={t} className="text-center">
                    <span className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-indigo-600 font-bold text-white ring-4 ring-white dark:ring-slate-900">
                      {i + 1}
                    </span>
                    <h3 className="mt-3 font-semibold">{t}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{d}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* templates */}
        <section id="templates" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <SectionTitle eyebrow="Templates" title="Four clean designs that ATS software can read" text="Switch any time; your content stays the same." />
          <div className="mt-12 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {TEMPLATES.map((t) => (
              <Link key={t} href="/editor/demo" className="group">
                <div className="flex justify-center overflow-hidden rounded-xl bg-slate-100 p-3 ring-1 ring-slate-200 transition group-hover:-translate-y-1 group-hover:shadow-xl group-hover:ring-indigo-300 dark:bg-slate-800 dark:ring-slate-700">
                  <ResumeThumb resume={{ ...sample, design: { ...sample.design, template: t } }} width={220} className="rounded shadow" />
                </div>
                <p className="mt-3 font-semibold">{TEMPLATE_INFO[t].name}</p>
                <p className="text-sm text-slate-500">{TEMPLATE_INFO[t].description}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-3xl px-5">
            <SectionTitle eyebrow="FAQ" title="Questions students ask" />
            <div className="mt-10 divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {q}
                    <span className="text-xl text-slate-400 transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* final CTA */}
        <section className="px-5 py-20">
          <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 px-6 py-14 text-center text-white shadow-2xl shadow-indigo-900/30">
            <h2 className="text-3xl font-bold sm:text-4xl">Your next application deserves a better resume</h2>
            <p className="mx-auto mt-3 max-w-xl text-indigo-100">Start from a sample, paste the job description, and see exactly what to fix.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/editor/demo" className="rounded-lg bg-white px-5 py-3 font-semibold text-indigo-700 shadow transition hover:bg-indigo-50">
                Start building — free
              </Link>
              <Link href="/signup" className="rounded-lg border border-white/40 px-5 py-3 font-semibold text-white transition hover:bg-white/10">
                Create an account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800">
        HireReady, a student project · Built with Next.js, TypeScript, Tailwind CSS, Drizzle and Claude
      </footer>
    </div>
  );
}
