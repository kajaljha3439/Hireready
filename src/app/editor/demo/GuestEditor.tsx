"use client";
import { useState } from "react";
import { Editor, GUEST_KEY } from "@/components/editor/Editor";
import { ResumeSchema } from "@/lib/resume/schema";
import { sampleResume } from "@/lib/resume/sample";
import { useIsClient } from "@/lib/useLocalStorage";

/** Guest mode loads the resume saved in this browser (or the sample on first visit). */
export function GuestEditor() {
  const isClient = useIsClient();
  if (!isClient) return <div className="grid h-dvh place-items-center text-slate-500">Loading editor…</div>;
  return <ClientGuestEditor />;
}

/** Only rendered in the browser, so it can read localStorage in its initial state. */
function ClientGuestEditor() {
  const [initial] = useState(() => {
    try {
      const r = ResumeSchema.safeParse(JSON.parse(localStorage.getItem(GUEST_KEY) ?? "null"));
      if (r.success) return r.data;
    } catch {
      /* ignore broken data */
    }
    return sampleResume();
  });
  return <Editor mode={{ kind: "local" }} initialTitle="My resume" initialData={initial} />;
}
