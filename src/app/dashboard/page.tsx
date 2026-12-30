import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { ResumeThumb } from "@/components/ResumeThumb";
import { ThemeToggle } from "@/components/ThemeToggle";
import { analyzeResume } from "@/lib/ats/analyze";
import { getCurrentUser, listResumes } from "@/lib/auth/dal";
import { ResumeSchema } from "@/lib/resume/schema";
import { DashboardActions, ResumeCardMenu } from "./DashboardClient";

export const metadata = { title: "My resumes — HireReady" };

export default function Dashboard() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="" width={28} height={28} />
            <span>
              Hire<span className="text-indigo-600">Ready</span>
            </span>
          </Link>
          <Suspense fallback={<span className="ml-auto" />}>
            <UserMenu />
          </Suspense>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">My resumes</h1>
            <p className="text-sm text-slate-500">Tip: keep one tailored copy per company — duplicate, then adjust it to the job description.</p>
          </div>
          <DashboardActions />
        </div>
        <Suspense fallback={<CardsSkeleton />}>
          <ResumeCards />
        </Suspense>
      </main>
    </div>
  );
}

function CardsSkeleton() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading resumes">
      {[0, 1, 2].map((i) => (
        <li key={i} className="card h-[300px] animate-pulse bg-slate-100 dark:bg-slate-800" />
      ))}
    </ul>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <>
      <span className="ml-auto hidden text-sm text-slate-500 sm:inline">Hi, {user.name}</span>
      <form action={logout}>
        <button type="submit" className="btn-ghost">
          Log out
        </button>
      </form>
    </>
  );
}

async function ResumeCards() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await listResumes(user.id);
  const cards = rows.map((r) => {
    const parsed = ResumeSchema.safeParse(r.data);
    return {
      id: r.id,
      title: r.title,
      updatedAt: r.updatedAt,
      resume: parsed.success ? parsed.data : null,
      score: parsed.success ? analyzeResume(parsed.data).score : null,
    };
  });

  if (cards.length === 0)
    return (
      <div className="card flex flex-col items-center px-6 py-14 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-2xl dark:bg-indigo-950">📄</div>
        <h2 className="mt-4 text-lg font-semibold">No resumes yet</h2>
        <p className="mt-1 max-w-sm text-sm text-slate-500">Start from the sample to see how a strong resume looks, or begin with a blank page.</p>
      </div>
    );

  const scores = cards.map((c) => c.score ?? 0);
  const best = Math.max(...scores);
  const stats = [
    { label: "Resumes", value: cards.length },
    { label: "Best general score", value: best },
    { label: "Last edited", value: cards[0].updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) },
  ];
  const tone = (n: number) =>
    n >= 75
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
      : n >= 50
        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
        : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300";

  return (
    <>
      <dl className="mb-6 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="card px-4 py-3">
            <dt className="text-xs text-slate-500">{s.label}</dt>
            <dd className="mt-0.5 text-xl font-bold">{s.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mb-3 text-xs text-slate-500">
        Scores here check structure and bullet quality. Open a resume and paste a job description for a job-specific match.
      </p>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <li
            key={c.id}
            className="card group relative flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-xl dark:hover:border-indigo-800"
          >
            <Link href={`/editor/${c.id}`} className="absolute inset-0 z-[1] rounded-xl" aria-label={`Open ${c.title}`} />
            <div className="relative flex h-52 justify-center overflow-hidden bg-slate-100 pt-4 dark:bg-slate-800">
              {c.resume ? (
                <ResumeThumb resume={c.resume} width={220} className="rounded-t shadow-md transition duration-300 group-hover:scale-[1.03]" />
              ) : (
                <span className="self-center text-sm text-slate-400">Preview unavailable</span>
              )}
              <span className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent dark:from-slate-900" />
              {c.score !== null && (
                <span
                  className={`absolute top-3 left-3 rounded-full px-2 py-0.5 text-xs font-semibold shadow-sm ${c.score < 10 ? "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300" : tone(c.score)}`}
                >
                  {c.score < 10 ? "Not started" : `Score ${c.score}`}
                </span>
              )}
            </div>
            <div className="flex items-start justify-between gap-2 p-4 pt-2">
              <div className="min-w-0">
                <h2 className="truncate font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">{c.title}</h2>
                <p className="truncate text-xs text-slate-500">
                  {c.resume?.basics.name || "No name yet"} · Edited{" "}
                  {c.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <div className="relative z-[2]">
                <ResumeCardMenu id={c.id} title={c.title} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
