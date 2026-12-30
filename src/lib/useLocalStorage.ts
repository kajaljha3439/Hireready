"use client";
/**
 * Read/write a localStorage value as React state, using useSyncExternalStore
 * (the React-recommended way to read browser-only data without effects or
 * hydration mismatches). Returns `null` during server rendering.
 */
import { useCallback, useSyncExternalStore } from "react";

const EVENT = "local-storage";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback); // other tabs
  window.addEventListener(EVENT, callback); // this tab
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

export function writeLocalStorage(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage full or blocked */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useLocalStorage(key: string): [string | null, (value: string | null) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const set = useCallback((v: string | null) => writeLocalStorage(key, v), [key]);
  return [value, set];
}

/** True after hydration on the client, false during server rendering. */
export function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
