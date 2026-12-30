import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="animate-fade-up">
        <p className="text-7xl font-extrabold text-indigo-600">404</p>
        <h1 className="mt-3 text-2xl font-bold">This page didn&apos;t pass the screening</h1>
        <p className="mt-2 text-slate-500">The page or resume you&apos;re looking for doesn&apos;t exist, or it belongs to another account.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="btn-ghost">
            Home
          </Link>
          <Link href="/dashboard" className="btn-primary">
            My resumes
          </Link>
        </div>
      </div>
    </main>
  );
}
