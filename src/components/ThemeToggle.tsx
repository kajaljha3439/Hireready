"use client";
import { useSyncExternalStore } from "react";

const EVENT = "theme-change";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
const isDark = () => document.documentElement.classList.contains("dark");

/** Dark mode switch. The initial class is set by a script in layout.tsx to avoid a flash. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => null);
  const toggle = () => {
    const next = !isDark();
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <button type="button" onClick={toggle} className={`btn-icon ${className}`} title="Toggle dark mode" aria-label="Toggle dark mode">
      {dark === null ? "◐" : dark ? "☀️" : "🌙"}
    </button>
  );
}
