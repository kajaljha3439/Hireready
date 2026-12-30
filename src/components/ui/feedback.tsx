"use client";
/**
 * App-wide feedback without any library:
 *   toast("Version saved")                       → small notification, bottom-right
 *   await confirmDialog({ title, body, danger }) → accessible modal, resolves true/false
 * Both are tiny external stores read with useSyncExternalStore; <FeedbackRoot/> renders them once in the root layout.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; text: string; kind: ToastKind; action?: { label: string; run: () => void } };
type ConfirmOpts = { title: string; body?: string; confirmLabel?: string; danger?: boolean };
type State = { toasts: ToastItem[]; confirm: (ConfirmOpts & { resolve: (ok: boolean) => void }) | null };

let state: State = { toasts: [], confirm: null };
const listeners = new Set<() => void>();
const emit = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER: State = { toasts: [], confirm: null };

let nextId = 1;
export function toast(text: string, kind: ToastKind = "success", action?: ToastItem["action"]) {
  const id = nextId++;
  emit({ toasts: [...state.toasts.slice(-3), { id, text, kind, action }] });
  setTimeout(() => dismiss(id), kind === "error" ? 6000 : 3500);
}
const dismiss = (id: number) => emit({ toasts: state.toasts.filter((t) => t.id !== id) });

export function confirmDialog(opts: ConfirmOpts): Promise<boolean> {
  return new Promise((resolve) => emit({ confirm: { ...opts, resolve } }));
}

const ICON: Record<ToastKind, string> = { success: "✓", error: "!", info: "i" };
const TONE: Record<ToastKind, string> = {
  success: "bg-emerald-500",
  error: "bg-red-500",
  info: "bg-indigo-500",
};

export function FeedbackRoot() {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
  return (
    <>
      <div className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        {s.toasts.map((t) => (
          <div
            key={t.id}
            className="animate-toast-in pointer-events-auto flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
            role={t.kind === "error" ? "alert" : "status"}
          >
            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white ${TONE[t.kind]}`}>{ICON[t.kind]}</span>
            <span className="flex-1">{t.text}</span>
            {t.action && (
              <button
                type="button"
                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                onClick={() => {
                  t.action!.run();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" className="text-slate-400 hover:text-slate-600" onClick={() => dismiss(t.id)} aria-label="Dismiss">
              ×
            </button>
          </div>
        ))}
      </div>
      {s.confirm && <ConfirmModal key={s.confirm.title} opts={s.confirm} />}
    </>
  );
}

function ConfirmModal({ opts }: { opts: NonNullable<State["confirm"]> }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal(); // native <dialog>: focus trap, Esc to close, backdrop
  }, []);
  const close = (ok: boolean) => {
    opts.resolve(ok);
    emit({ confirm: null });
  };
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close(false);
      }}
      onClick={(e) => e.target === ref.current && close(false)}
      className="animate-pop-in m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="p-5">
        <h2 className="text-lg font-semibold">{opts.title}</h2>
        {opts.body && <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{opts.body}</p>}
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/40">
        <button type="button" className="btn-ghost" onClick={() => close(false)}>
          Cancel
        </button>
        <button
          type="button"
          autoFocus
          className={opts.danger ? "btn-primary bg-red-600 hover:bg-red-500 focus-visible:outline-red-600" : "btn-primary"}
          onClick={() => close(true)}
        >
          {opts.confirmLabel ?? "Confirm"}
        </button>
      </div>
    </dialog>
  );
}
