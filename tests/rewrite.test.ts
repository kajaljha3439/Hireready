import { describe, expect, it } from "vitest";
import { rewriteBulletLocally } from "@/lib/ai/heuristic";

describe("offline bullet rewriter", () => {
  it("replaces weak openers with action verbs", () => {
    const out = rewriteBulletLocally("Made a dashboard for the sales team.");
    expect(out).toHaveLength(3);
    expect(out[0].startsWith("Built a dashboard")).toBe(true);
    expect(out.every((s) => !s.endsWith("."))).toBe(true);
  });

  it("uses [placeholders] instead of inventing numbers", () => {
    const out = rewriteBulletLocally("Worked on fixing bugs in the REST API");
    expect(out[0]).toMatch(/^Resolved bugs in the REST API/);
    for (const s of out) {
      const digits = s.replace(/\[[^\]]*\]/g, "").match(/\d/g);
      expect(digits).toBeNull(); // any number must be inside [brackets]
      expect(s).toMatch(/\[[^\]]+\]/);
    }
  });

  it("keeps real numbers and does not add placeholders to measured bullets", () => {
    const out = rewriteBulletLocally("Developed an API serving 2,000 requests per day");
    expect(out[0]).toBe("Developed an API serving 2,000 requests per day");
    expect(out.some((s) => s.includes("["))).toBe(false);
  });

  it("turns the -ing verb after a weak opener into the action verb (no 'Managed managing')", () => {
    expect(rewriteBulletLocally("Responsible for managing the college placement portal")[0]).toMatch(/^Managed the college placement portal/);
    expect(rewriteBulletLocally("Helped in testing the mobile app")[0]).toMatch(/^Tested the mobile app/);
    expect(rewriteBulletLocally("Involved in organising the tech fest")[0]).toMatch(/^Organised the tech fest/);
    for (const out of [
      rewriteBulletLocally("Responsible for managing the college placement portal"),
      rewriteBulletLocally("Worked on designing the UI"),
    ])
      for (const s of out) expect(s).not.toMatch(/^\w+ \w+ing\b/);
  });

  it("returns nothing for an empty bullet", () => {
    expect(rewriteBulletLocally("   ")).toEqual([]);
  });
});
