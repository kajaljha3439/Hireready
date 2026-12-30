import { describe, expect, it } from "vitest";
import { historyReducer, type HistoryState } from "@/components/editor/useHistory";

const start: HistoryState<string> = { past: [], present: "a", future: [], lastAt: 0 };

describe("undo / redo history", () => {
  it("undoes and redoes", () => {
    let s = historyReducer(start, { type: "set", value: "b", now: 1000 });
    s = historyReducer(s, { type: "set", value: "c", now: 5000 });
    s = historyReducer(s, { type: "undo" });
    expect(s.present).toBe("b");
    s = historyReducer(s, { type: "undo" });
    expect(s.present).toBe("a");
    s = historyReducer(s, { type: "redo" });
    expect(s.present).toBe("b");
  });

  it("merges fast typing in the same field into one undo step", () => {
    let s = historyReducer(start, { type: "set", value: "ab", key: "name", now: 1000 });
    s = historyReducer(s, { type: "set", value: "abc", key: "name", now: 1200 });
    s = historyReducer(s, { type: "set", value: "abcd", key: "name", now: 1400 });
    expect(s.past).toEqual(["a"]);
    s = historyReducer(s, { type: "undo" });
    expect(s.present).toBe("a");
  });

  it("does not merge edits in different fields", () => {
    let s = historyReducer(start, { type: "set", value: "b", key: "name", now: 1000 });
    s = historyReducer(s, { type: "set", value: "c", key: "email", now: 1100 });
    expect(s.past).toEqual(["a", "b"]);
  });

  it("a new edit clears the redo stack", () => {
    let s = historyReducer(start, { type: "set", value: "b", now: 1000 });
    s = historyReducer(s, { type: "undo" });
    s = historyReducer(s, { type: "set", value: "z", now: 9000 });
    expect(s.future).toEqual([]);
  });
});
