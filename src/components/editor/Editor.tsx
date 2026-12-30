"use client";
/**
 * The editor screen: form on the left, live preview on the right.
 *
 *   edit -> history (undo/redo) -> autosave (server or localStorage) -> preview + live ATS score
 */
import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { analyzeResume } from "@/lib/ats/analyze";
import type { Resume } from "@/lib/resume/schema";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { ThemeToggle } from "../ThemeToggle";
import { toast } from "../ui/feedback";
import { AtsPanel, ScoreRing } from "./AtsPanel";
import { ContentPanel } from "./ContentPanel";
import { DesignPanel } from "./DesignPanel";
import { Preview } from "./Preview";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { useHistory } from "./useHistory";
import { VersionsPanel } from "./VersionsPanel";

type Mode = { kind: "cloud"; resumeId: string } | { kind: "local" };
type SaveState = "saved" | "saving" | "unsaved" | "error";
export const GUEST_KEY = "hireready:guest-resume";
const TABS = [
  { id: "content", label: "✏️ Content" },
  { id: "design", label: "🎨 Design" },
  { id: "ats", label: "🎯 ATS check" },
  { id: "versions", label: "🕘 Versions" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function Editor({ mode, initialTitle, initialData }: { mode: Mode; initialTitle: string; initialData: Resume }) {
  const history = useHistory<Resume>(initialData);
  const resume = history.value;
  const [title, setTitle] = useState(initialTitle);
  const [tab, setTab] = useState<Tab>("content");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [save, setSave] = useState<SaveState>("saved");
  const [showKeys, setShowKeys] = useState(false);
  const [welcomed, setWelcomed] = useLocalStorage("hireready:welcomed");
  const jdKey = mode.kind === "cloud" ? `hireready:jd:${mode.resumeId}` : "hireready:jd:guest";
  const [storedJd, setJd] = useLocalStorage(jdKey); // the pasted job description survives reloads
  const jd = storedJd ?? "";

  // ---- autosave (debounced) ---------------------------------------------------
  const latest = useRef({ resume, title });
  useEffect(() => {
    latest.current = { resume, title };
  }, [resume, title]);
  const first = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const doSave = useCallback(
    async (manual = false) => {
      clearTimeout(timer.current);
      const { resume: data, title: t } = latest.current;
      if (mode.kind === "local") {
        localStorage.setItem(GUEST_KEY, JSON.stringify(data));
        setSave("saved");
        if (manual) toast("Saved in this browser");
        return;
      }
      setSave("saving");
      try {
        const res = await fetch(`/api/resumes/${mode.resumeId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: t.trim() || "Untitled resume", data }),
        });
        setSave(res.ok ? "saved" : "error");
        if (!res.ok) toast("Couldn't save your changes. We'll retry on your next edit.", "error");
        else if (manual) toast("All changes saved");
      } catch {
        setSave("error");
        toast("You seem to be offline. Changes will save when you're back.", "error");
      }
    },
    [mode],
  );

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSave("unsaved");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => doSave(), 1000);
  }, [resume, title, doSave]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (save === "unsaved" || save === "saving") e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [save]);

  // ---- keyboard shortcuts ------------------------------------------------------
  const exportPdf = useCallback(() => {
    const prev = document.title;
    document.title = (resume.basics.name || "Resume").replace(/\s+/g, "_") + "_Resume"; // becomes the PDF file name
    window.print();
    document.title = prev;
  }, [resume.basics.name]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if (e.key === "?" && !typing) {
        e.preventDefault();
        setShowKeys(true);
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        history.undo();
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        history.redo();
      } else if (k === "s") {
        e.preventDefault();
        doSave(true);
      } else if (k === "p") {
        e.preventDefault();
        exportPdf();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [history, doSave, exportPdf]);

  // ---- live ATS score (deferred so typing stays smooth) ----------------------------
  const deferredResume = useDeferredValue(resume);
  const deferredJd = useDeferredValue(jd);
  const ats = useMemo(() => analyzeResume(deferredResume, deferredJd), [deferredResume, deferredJd]);

  const onChange = history.set;
  const restore = (data: Resume) => {
    history.set(data);
    toast("Version restored", "success", { label: "Undo", run: history.undo });
  };
  const saveLabel = {
    saved: mode.kind === "local" ? "Saved in this browser" : "All changes saved",
    saving: "Saving…",
    unsaved: "Unsaved changes",
    error: "⚠ Save failed — retrying on next edit",
  }[save];

  return (
    <div className="flex h-dvh flex-col bg-slate-100 dark:bg-slate-950">
      {/* top bar */}
      <header className="no-print flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
        <Link href={mode.kind === "cloud" ? "/dashboard" : "/"} className="btn-icon" aria-label="Back">
          ←
        </Link>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="max-w-[16rem] min-w-0 flex-1 rounded-md bg-transparent px-2 py-1 font-semibold outline-none hover:bg-slate-100 focus:bg-slate-100 dark:hover:bg-slate-800 dark:focus:bg-slate-800"
          aria-label="Resume title"
          maxLength={80}
        />
        <span className={`hidden items-center gap-1.5 text-xs sm:inline-flex ${save === "error" ? "text-red-600" : "text-slate-500"}`} aria-live="polite">
          <span
            className={`h-2 w-2 rounded-full ${save === "saved" ? "bg-emerald-500" : save === "error" ? "bg-red-500" : "animate-pulse bg-amber-400"}`}
            aria-hidden
          />
          {saveLabel}
        </span>
        {mode.kind === "local" && (
          <Link
            href="/signup?import=1"
            className="hidden rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 md:inline dark:bg-indigo-950 dark:text-indigo-300"
          >
            Guest mode — sign up to save online
          </Link>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" className="btn-icon" onClick={history.undo} disabled={!history.canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
            ↶
          </button>
          <button type="button" className="btn-icon" onClick={history.redo} disabled={!history.canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo">
            ↷
          </button>
          <button
            type="button"
            onClick={() => setTab("ats")}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="ATS score"
          >
            <ScoreRing score={ats.score} size={34} />
            <span className="hidden text-xs font-medium lg:inline">ATS</span>
          </button>
          <button
            type="button"
            className="btn-icon hidden md:grid"
            onClick={() => setShowKeys(true)}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            ⌨
          </button>
          <ThemeToggle />
          <button type="button" className="btn-primary" onClick={exportPdf} title="Download PDF (Ctrl+P)">
            ⬇ PDF
          </button>
        </div>
      </header>

      {/* mobile switcher */}
      <div className="no-print flex border-b border-slate-200 bg-white md:hidden dark:border-slate-800 dark:bg-slate-900">
        {(["edit", "preview"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setMobileView(v)}
            className={`flex-1 py-2 text-sm font-medium ${mobileView === v ? "border-b-2 border-indigo-600 text-indigo-600" : "text-slate-500"}`}
          >
            {v === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        {/* left: editor */}
        <aside
          className={`no-print flex w-full flex-col border-r border-slate-200 bg-white md:w-[440px] lg:w-[480px] dark:border-slate-800 dark:bg-slate-900 ${mobileView === "edit" ? "" : "hidden md:flex"}`}
        >
          <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 p-2 dark:border-slate-800" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap ${tab === t.id ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
              >
                {t.label}
                {t.id === "ats" && (
                  <span
                    className={`ml-1.5 rounded-full px-1.5 py-px text-[10px] font-bold ${tab === "ats" ? "bg-white/20 text-white" : ats.score >= 75 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : ats.score >= 50 ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"}`}
                  >
                    {ats.score}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="flex-1 overflow-y-auto p-3">
            {welcomed === null && tab === "content" && (
              <div className="animate-fade-up relative mb-3 rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-violet-50 p-4 text-sm dark:border-indigo-900 dark:from-indigo-950/60 dark:to-violet-950/40">
                <button
                  type="button"
                  className="absolute top-2 right-2 text-slate-400 hover:text-slate-600"
                  onClick={() => setWelcomed("1")}
                  aria-label="Dismiss tips"
                >
                  ×
                </button>
                <p className="font-semibold">👋 Welcome! Three quick tips</p>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                  <li>Edit the sample, or replace it with your own details. Everything saves automatically.</li>
                  <li>
                    Open <b>🎯 ATS check</b> and paste a job description to see your score and missing keywords.
                  </li>
                  <li>
                    Click <b>✨ Improve</b> next to any bullet to make it stronger.
                  </li>
                </ol>
                <button type="button" className="btn-primary mt-3 py-1.5 text-xs" onClick={() => setWelcomed("1")}>
                  Got it
                </button>
              </div>
            )}
            {tab === "content" && <ContentPanel resume={resume} onChange={onChange} jobDescription={jd} />}
            {tab === "design" && <DesignPanel resume={resume} onChange={onChange} />}
            {tab === "ats" && <AtsPanel resume={resume} result={ats} jd={jd} setJd={setJd} onChange={onChange} />}
            {tab === "versions" && <VersionsPanel resumeId={mode.kind === "cloud" ? mode.resumeId : undefined} onRestore={restore} flushSave={doSave} />}
          </div>
          <footer className="hidden border-t border-slate-200 px-3 py-1.5 text-[11px] text-slate-400 md:block dark:border-slate-800">
            Press <kbd className="rounded border border-slate-300 px-1 dark:border-slate-700">?</kbd> for keyboard shortcuts
          </footer>
        </aside>

        {/* right: preview */}
        <main className={`min-w-0 flex-1 ${mobileView === "preview" ? "" : "hidden md:block"}`}>
          <Preview resume={resume} />
        </main>
      </div>
      {showKeys && <ShortcutsDialog onClose={() => setShowKeys(false)} />}
    </div>
  );
}
