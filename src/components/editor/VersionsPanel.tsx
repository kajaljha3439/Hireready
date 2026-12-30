"use client";
/** Version history: named snapshots you can restore (restoring is itself undoable). */
import Link from "next/link";
import { useEffect, useState } from "react";
import { ResumeSchema, type Resume } from "@/lib/resume/schema";
import { confirmDialog, toast } from "../ui/feedback";

type Version = { id: string; label: string; createdAt: string; data: unknown };

export function VersionsPanel({ resumeId, onRestore, flushSave }: { resumeId?: string; onRestore: (data: Resume) => void; flushSave: () => Promise<void> }) {
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [reloadTick, setReloadTick] = useState(0);
  const load = () => setReloadTick((t) => t + 1);
  useEffect(() => {
    if (!resumeId) return;
    let cancelled = false;
    fetch(`/api/resumes/${resumeId}/versions`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setVersions(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [resumeId, reloadTick]);

  if (!resumeId)
    return (
      <div className="card p-4 text-sm">
        <p className="mb-3">
          Version history is saved to your account. <b>Sign up free</b> to keep multiple resumes and versions (your guest resume is imported automatically).
        </p>
        <Link href="/signup?import=1" className="btn-primary inline-block">
          Create free account
        </Link>
      </div>
    );

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await flushSave(); // snapshot what you see, not a stale copy
      const res = await fetch(`/api/resumes/${resumeId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim() || `Version ${new Date().toLocaleString()}` }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Could not save");
      setLabel("");
      load();
      toast("Version saved");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h3 className="mb-1 font-semibold">Save a version</h3>
        <p className="mb-2 text-xs text-slate-500">e.g. “Before tailoring for Infosys”. Your work is also autosaved continuously.</p>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Version name"
            maxLength={80}
            onKeyDown={(e) => e.key === "Enter" && save()}
          />
          <button type="button" className="btn-primary" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
      <div>
        <h3 className="mb-2 font-semibold">History</h3>
        {versions === null ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : versions.length === 0 ? (
          <p className="text-sm text-slate-500">No saved versions yet.</p>
        ) : (
          <ul className="space-y-2">
            {versions.map((v) => (
              <li key={v.id} className="card flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{v.label}</div>
                  <div className="text-xs text-slate-500">{new Date(v.createdAt).toLocaleString()}</div>
                </div>
                <button
                  type="button"
                  className="btn-ghost shrink-0 text-xs"
                  onClick={async () => {
                    const parsed = ResumeSchema.safeParse(v.data);
                    if (!parsed.success) return toast("This version can't be read.", "error");
                    const ok = await confirmDialog({
                      title: `Restore “${v.label}”?`,
                      body: "Your current resume will be replaced by this version. You can undo it straight after.",
                      confirmLabel: "Restore",
                    });
                    if (ok) onRestore(parsed.data);
                  }}
                >
                  Restore
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
