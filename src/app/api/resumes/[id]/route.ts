import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteResume, getCurrentUser, getResume, updateResume } from "@/lib/auth/dal";
import { ResumeSchema } from "@/lib/resume/schema";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const resume = await getResume(user.id, (await params).id);
  if (!resume) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ id: resume.id, title: resume.title, data: resume.data, updatedAt: resume.updatedAt });
}

const PatchSchema = z.object({ title: z.string().trim().min(1).max(80).optional(), data: ResumeSchema.optional() });

/** Autosave endpoint: the editor sends the whole resume after you stop typing. */
export async function PUT(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid resume" }, { status: 400 });
  const ok = await updateResume(user.id, (await params).id, parsed.data);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ saved: true, at: new Date().toISOString() });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const ok = await deleteResume(user.id, (await params).id);
  return ok ? NextResponse.json({ deleted: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
