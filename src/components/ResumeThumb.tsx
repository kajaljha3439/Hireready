/**
 * A miniature, non-interactive render of a resume (real template, real data).
 * Works in Server and Client Components. `width` is the on-screen width in px.
 */
import type { Resume } from "@/lib/resume/schema";
import { ResumeDocument } from "./templates/Templates";

const PAGE_W = 793.7;
const PAGE_H = 1122.5;

export function ResumeThumb({ resume, width, className = "" }: { resume: Resume; width: number; className?: string }) {
  const scale = width / PAGE_W;
  return (
    <div className={`relative overflow-hidden bg-white ${className}`} style={{ width, height: PAGE_H * scale }} aria-hidden>
      <div className="pointer-events-none absolute top-0 left-0 origin-top-left select-none" style={{ width: PAGE_W, transform: `scale(${scale})` }}>
        <ResumeDocument resume={resume} />
      </div>
    </div>
  );
}
