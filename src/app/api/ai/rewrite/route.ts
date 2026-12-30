import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { rewriteBullet } from "@/lib/ai/claude";
import { getCurrentUser } from "@/lib/auth/dal";
import { rateLimit } from "@/lib/ratelimit";

const Body = z.object({
  bullet: z.string().trim().min(3, "Write the bullet point first").max(600),
  role: z.string().max(200).optional(),
  jobDescription: z.string().max(8000).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const user = await getCurrentUser();
  const key = user ? `u:${user.id}` : `ip:${(await headers()).get("x-forwarded-for") ?? "local"}`;
  if (!rateLimit(`rewrite:${key}`, user ? 30 : 10, 60_000)) return NextResponse.json({ error: "Too many requests — wait a minute." }, { status: 429 });

  const { bullet, ...context } = parsed.data;
  return NextResponse.json(await rewriteBullet(bullet, context));
}
