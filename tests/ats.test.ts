import { describe, expect, it } from "vitest";
import { analyzeResume, containsTerm, extractKeywords, normalize } from "@/lib/ats/analyze";
import { blankResume } from "@/lib/resume/schema";
import { SAMPLE_JD, sampleResume } from "@/lib/resume/sample";

describe("keyword matching", () => {
  it("matches tech names with symbols as whole words", () => {
    const t = normalize("Skilled in C++, Next.js and CI/CD.");
    expect(containsTerm(t, "c++")).toBe(true);
    expect(containsTerm(t, "next.js")).toBe(true);
    expect(containsTerm(t, "ci/cd")).toBe(true);
    expect(containsTerm(normalize("reactive programming"), "react")).toBe(false);
    expect(containsTerm(normalize("C# developer"), "c")).toBe(false);
  });

  it("extracts skills from a job description and marks required ones", () => {
    const kws = extractKeywords(SAMPLE_JD);
    const byTerm = Object.fromEntries(kws.map((k) => [k.term, k]));
    expect(byTerm["javascript"]?.weight).toBe(2); // "(must have)"
    expect(byTerm["react"]).toBeDefined();
    expect(byTerm["next.js"]).toBeDefined();
    expect(byTerm["jest"]?.weight).toBe(1); // "nice to have"
    expect(byTerm["aws"]).toBeDefined();
  });

  it("does not treat the English word 'go' as the Go language", () => {
    const kws = extractKeywords("We want a go-getter who can go above and beyond. Must know Python and Python testing.");
    expect(kws.find((k) => k.term === "go")).toBeUndefined();
    expect(kws.find((k) => k.term === "python")).toBeDefined();
  });
});

describe("analyzeResume", () => {
  it("scores the sample against the sample JD and finds missing keywords", () => {
    const r = analyzeResume(sampleResume(), SAMPLE_JD);
    expect(r.hasJd).toBe(true);
    expect(r.score).toBeGreaterThan(30);
    expect(r.score).toBeLessThan(95);
    const missing = r.keywords.filter((k) => !k.matched).map((k) => k.term);
    expect(missing).toContain("jest");
    expect(missing).toContain("aws");
    expect(r.keywords.find((k) => k.term === "react")?.matched).toBe(true);
    expect(r.suggestions[0].severity).toBe("high");
  });

  it("gives a blank resume a low score with helpful suggestions", () => {
    const r = analyzeResume(blankResume());
    expect(r.hasJd).toBe(false);
    expect(r.score).toBeLessThan(25);
    expect(r.suggestions.length).toBeGreaterThan(3);
  });

  it("rewards strong, measurable bullet points", () => {
    const weak = sampleResume();
    const strong = sampleResume();
    strong.experience[0].bullets = [
      "Built a React sales dashboard used by 40+ staff, cutting report time by 60%",
      "Resolved 25 REST API bugs, reducing error rate by 30%",
      "Wrote 120 Jest unit tests, raising coverage from 40% to 85%",
    ];
    expect(analyzeResume(strong).score).toBeGreaterThan(analyzeResume(weak).score);
  });

  it("ignores hidden sections", () => {
    const r = sampleResume();
    const before = analyzeResume(r, SAMPLE_JD).keywords.find((k) => k.term === "typescript")!.matched;
    r.hidden.push("skills");
    const after = analyzeResume(r, SAMPLE_JD).keywords.find((k) => k.term === "typescript")!.matched;
    expect(before).toBe(true);
    expect(after).toBe(false);
  });
});
