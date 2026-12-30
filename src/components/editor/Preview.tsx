"use client";
/**
 * Live A4 preview, scaled to fit the pane.
 * For "Download PDF" a second, unscaled copy is rendered straight under <body>
 * (a portal) and shown only when printing: Chrome clips printed content that sits
 * inside a scrolling panel, so the on-screen preview itself can't be printed reliably.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIsClient } from "@/lib/useLocalStorage";
import type { Resume } from "@/lib/resume/schema";
import { ResumeDocument } from "../templates/Templates";

const PAGE_W = 793.7; // 210mm at 96 dpi
const PAGE_H = 1122.5; // 297mm

export function Preview({ resume }: { resume: Resume }) {
  const wrap = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.7);
  const [zoom, setZoom] = useState<number | "fit">("fit"); // "fit" follows the pane width
  const scale = zoom === "fit" ? fitScale : zoom;
  const [height, setHeight] = useState(PAGE_H);
  const isClient = useIsClient();

  useEffect(() => {
    const w = wrap.current,
      p = page.current;
    if (!w || !p) return;
    const ro = new ResizeObserver(() => {
      setFitScale(Math.min(1.1, (w.clientWidth - 32) / PAGE_W));
      setHeight(p.offsetHeight);
    });
    ro.observe(w);
    ro.observe(p);
    return () => ro.disconnect();
  }, []);

  const pages = Math.max(1, Math.ceil((height - 2) / PAGE_H));
  const step = (d: number) => setZoom(Math.min(1.6, Math.max(0.3, Math.round((scale + d) * 10) / 10)));
  return (
    <div className="relative h-full">
      <div ref={wrap} className="h-full overflow-auto p-4 pb-20">
        {pages > 1 && (
          <div className="no-print mx-auto mb-3 max-w-md rounded-lg bg-amber-100 px-3 py-2 text-center text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            Your resume is {pages} pages. Freshers should aim for <b>1 page</b> — try the Compact template or a smaller text size.
          </div>
        )}
        {isClient &&
          createPortal(
            <div id="resume-print" className="print-only">
              <ResumeDocument resume={resume} />
            </div>,
            document.body,
          )}
        <div className="mx-auto" style={{ width: PAGE_W * scale, height: height * scale }}>
          <div ref={page} className="relative origin-top-left shadow-2xl shadow-slate-900/20" style={{ transform: `scale(${scale})`, width: PAGE_W }}>
            <ResumeDocument resume={resume} />
            {Array.from({ length: pages - 1 }, (_, i) => (
              <div
                key={i}
                className="no-print pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-red-400"
                style={{ top: PAGE_H * (i + 1) }}
              >
                <span className="absolute right-2 -translate-y-full bg-red-400 px-1.5 text-[11px] text-white">Page {i + 2}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* floating preview toolbar */}
      <div className="no-print absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2 py-1 text-xs shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
        <span
          className={`mr-1 rounded-full px-2 py-0.5 font-medium ${pages === 1 ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"}`}
          title={pages === 1 ? "Perfect: one page" : "Aim for one page"}
        >
          {pages === 1 ? "✓ 1 page" : `${pages} pages`}
        </span>
        <button type="button" className="btn-icon h-7 min-w-7" onClick={() => step(-0.1)} aria-label="Zoom out">
          −
        </button>
        <span className="w-10 text-center tabular-nums">{Math.round(scale * 100)}%</span>
        <button type="button" className="btn-icon h-7 min-w-7" onClick={() => step(0.1)} aria-label="Zoom in">
          +
        </button>
        <button
          type="button"
          className={`rounded-full px-2 py-1 font-medium ${zoom === "fit" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
          onClick={() => setZoom("fit")}
        >
          Fit
        </button>
      </div>
    </div>
  );
}
