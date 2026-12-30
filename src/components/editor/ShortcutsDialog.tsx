"use client";
import { useEffect, useRef } from "react";

const KEYS: [string[], string][] = [
  [["Ctrl", "Z"], "Undo"],
  [["Ctrl", "Shift", "Z"], "Redo (or Ctrl + Y)"],
  [["Ctrl", "S"], "Save now"],
  [["Ctrl", "P"], "Download PDF"],
  [["Space", "↑ ↓"], "Move a focused drag handle"],
  [["?"], "Show this list"],
];

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="animate-pop-in m-auto w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Keyboard shortcuts</h2>
        <button type="button" className="btn-icon" onClick={() => ref.current?.close()} aria-label="Close">
          ×
        </button>
      </div>
      <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
        {KEYS.map(([keys, label]) => (
          <li key={label} className="flex items-center justify-between py-2">
            <span className="text-slate-600 dark:text-slate-300">{label}</span>
            <span className="flex gap-1">
              {keys.map((k) => (
                <kbd
                  key={k}
                  className="rounded-md border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-mono text-xs shadow-[0_1px_0_rgb(0_0_0/0.1)] dark:border-slate-600 dark:bg-slate-800"
                >
                  {k}
                </kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">On a Mac, use ⌘ instead of Ctrl.</p>
    </dialog>
  );
}
