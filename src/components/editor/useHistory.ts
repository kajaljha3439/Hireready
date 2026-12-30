"use client";
/**
 * Step 7 — undo / redo.
 *
 * Keeps past and future snapshots of the resume. Typing in the same field
 * within 800 ms is merged into one undo step ("coalescing"), so Ctrl+Z undoes
 * a word or sentence instead of one letter.
 */
import { useCallback, useReducer } from "react";

const LIMIT = 100;
const MERGE_MS = 800;

export type HistoryState<T> = { past: T[]; present: T; future: T[]; lastKey?: string; lastAt: number };
type Action<T> = { type: "set"; value: T; key?: string; now: number } | { type: "undo" } | { type: "redo" } | { type: "reset"; value: T };

export function historyReducer<T>(s: HistoryState<T>, a: Action<T>): HistoryState<T> {
  switch (a.type) {
    case "set": {
      if (Object.is(a.value, s.present)) return s;
      const merge = a.key !== undefined && a.key === s.lastKey && a.now - s.lastAt < MERGE_MS;
      return {
        past: merge ? s.past : [...s.past, s.present].slice(-LIMIT),
        present: a.value,
        future: [],
        lastKey: a.key,
        lastAt: a.now,
      };
    }
    case "undo":
      if (!s.past.length) return s;
      return { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future], lastAt: 0 };
    case "redo":
      if (!s.future.length) return s;
      return { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1), lastAt: 0 };
    case "reset":
      // e.g. restoring a saved version — still undoable
      return { past: [...s.past, s.present].slice(-LIMIT), present: a.value, future: [], lastAt: 0 };
  }
}

export function useHistory<T>(initial: T) {
  const [state, dispatch] = useReducer(historyReducer<T>, { past: [], present: initial, future: [], lastAt: 0 });
  const set = useCallback((value: T, key?: string) => dispatch({ type: "set", value, key, now: Date.now() }), []);
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);
  const reset = useCallback((value: T) => dispatch({ type: "reset", value }), []);
  return { value: state.present, set, undo, redo, reset, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}
