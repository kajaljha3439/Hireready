import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { reviewResume } from "@/lib/ai/claude";
import { getCurrentUser } from "@/lib/auth/dal";
import { rateLimit } from "@/lib/ratelimit";
import { ResumeSchema } from "@/lib/resume/schema";
import { resumeToText } from "@/lib/resume/text";

const Body = z.object({ resume: ResumeSchema, jobDescription: z.string().trim().min(30, "Paste the job description first").max(8000) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const user = await getCurrentUser();
  const key = user ? `u:${user.id}` : `ip:${(await headers()).get("x-forwarded-for") ?? "local"}`;
  if (!rateLimit(`review:${key}`, user ? 10 : 3, 10 * 60_000))
    return NextResponse.json({ error: "Too many reviews — try again in a few minutes." }, { status: 429 });

  return NextResponse.json(await reviewResume(resumeToText(parsed.data.resume), parsed.data.jobDescription));
}
