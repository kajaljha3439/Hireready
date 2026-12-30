import { beforeAll, describe, expect, it } from "vitest";
import { blankResume, ResumeSchema } from "@/lib/resume/schema";
import { sampleResume } from "@/lib/resume/sample";

describe("resume schema", () => {
  it("accepts the sample and blank resumes", () => {
    expect(ResumeSchema.safeParse(sampleResume()).success).toBe(true);
    expect(ResumeSchema.safeParse(blankResume()).success).toBe(true);
  });
  it("rejects bad data", () => {
    const bad = { ...sampleResume(), design: { template: "fancy", accent: "red", fontScale: 5 } };
    expect(ResumeSchema.safeParse(bad).success).toBe(false);
    expect(ResumeSchema.safeParse({ hello: "world" }).success).toBe(false);
  });
});

describe("session tokens", () => {
  beforeAll(() => {
    process.env.SESSION_SECRET = "test-secret-that-is-long-enough-1234567890";
  });

  it("round-trips a user id and rejects tampered tokens", async () => {
    const { encrypt, decrypt } = await import("@/lib/auth/session");
    const token = await encrypt({ userId: "user-123" });
    expect(await decrypt(token)).toEqual({ userId: "user-123" });
    const tampered = token.slice(0, -2) + (token.endsWith("A") ? "BB" : "AA");
    expect(await decrypt(tampered)).toBeNull();
    expect(await decrypt(undefined)).toBeNull();
  });
});
