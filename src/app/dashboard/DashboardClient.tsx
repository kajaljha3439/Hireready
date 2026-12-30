"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { GUEST_KEY } from "@/components/editor/Editor";
import { confirmDialog, toast } from "@/components/ui/feedback";
import { useLocalStorage } from "@/lib/useLocalStorage";

async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong");
  return data;
}

export function DashboardActions() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  // A resume made in guest mode before signing up? Offer to import it.
  const [guestRaw, setGuestRaw] = useLocalStorage(GUEST_KEY);
  const guest = useMemo(() => {
    try {
      return JSON.parse(guestRaw ?? "null");
    } catch {
      return null;
    }
  }, [guestRaw]);

  const create = async (body: object) => {
    setBusy(true);
    try {
      const { id } = await api("/api/resumes", { method: "POST", body: JSON.stringify(body) });
      router.push(`/editor/${id}`);
    } catch (e) {
      toast((e as Error).message, "error");
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {guest ? (
        <button
          type="button"
          className="btn-ghost border-indigo-300"
          disabled={busy}
          onClick={async () => {
            await create({ title: "Imported from guest mode", from: "import", data: guest });
            setGuestRaw(null);
          }}
        >
          ⬆ Import guest resume
        </button>
      ) : null}
      <button type="button" className="btn-ghost" disabled={busy} onClick={() => create({ title: "Sample resume", from: "sample" })}>
        Start from sample
      </button>
      <button type="button" className="btn-primary" disabled={busy} onClick={() => create({ title: "Untitled resume", from: "blank" })}>
        + New resume
      </button>
    </div>
  );
}

export function ResumeCardMenu({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative z-10">
      <button type="button" className="btn-icon" onClick={() => setOpen(!open)} aria-label={`Options for ${title}`} aria-expanded={open}>
        ⋯
      </button>
      {open && (
        <div
          className="absolute top-10 right-0 w-40 overflow-hidden rounded-lg border border-slate-200 bg-white text-sm shadow-xl dark:border-slate-700 dark:bg-slate-900"
          onMouseLeave={() => setOpen(false)}
        >
          <button
            type="button"
            className="block w-full px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={async () => {
              const { id: newId } = await api("/api/resumes", {
                method: "POST",
                body: JSON.stringify({ title: `${title} (copy)`.slice(0, 80), from: "copy", copyOf: id }),
              });
              router.push(`/editor/${newId}`);
            }}
          >
            Duplicate
          </button>
          <button
            type="button"
            className="block w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
            onClick={async () => {
              setOpen(false);
              const ok = await confirmDialog({
                title: `Delete “${title}”?`,
                body: "This resume and all its saved versions will be deleted. This can't be undone.",
                confirmLabel: "Delete",
                danger: true,
              });
              if (!ok) return;
              await api(`/api/resumes/${id}`, { method: "DELETE" });
              toast(`Deleted “${title}”`);
              router.refresh();
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
