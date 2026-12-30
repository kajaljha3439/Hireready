import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getCurrentUser } from "@/lib/auth/dal";

/** Already logged in? Go straight to the dashboard. (Streamed, so the form itself is static.) */
async function RedirectIfLoggedIn() {
  if (await getCurrentUser()) redirect("/dashboard");
  return null;
}

const PERKS = [
  ["🗂️", "Several resumes", "One tailored copy for every company you apply to."],
  ["🕘", "Version history", "Save a snapshot before big changes and restore it any time."],
  ["☁️", "Saved online", "Open your resumes from any device."],
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <Suspense fallback={null}>
        <RedirectIfLoggedIn />
      </Suspense>
      <div className="relative flex flex-col items-center justify-center gap-6 px-4 py-12">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <Link href="/" className="flex items-center gap-2 text-xl font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={30} height={30} />
          <span>
            Hire<span className="text-indigo-600">Ready</span>
          </span>
        </Link>
        <div className="animate-fade-up w-full max-w-sm">{children}</div>
        <Link href="/editor/demo" className="text-sm text-slate-500 hover:underline">
          or try it without an account →
        </Link>
      </div>
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-12 text-white lg:flex lg:flex-col lg:justify-center">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative max-w-md">
          <h2 className="text-3xl leading-tight font-bold">Every application, tailored to the job.</h2>
          <p className="mt-3 text-indigo-100">A free account keeps all your work in one place.</p>
          <ul className="mt-10 space-y-6">
            {PERKS.map(([icon, title, text]) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 text-xl backdrop-blur">{icon}</span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-indigo-100">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
