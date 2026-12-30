import { NextResponse } from "next/server";
import { z } from "zod";
import { createResume, getCurrentUser, getResume, listResumes, MAX_RESUMES } from "@/lib/auth/dal";
import { blankResume, ResumeSchema } from "@/lib/resume/schema";
import { sampleResume } from "@/lib/resume/sample";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const rows = await listResumes(user.id);
  return NextResponse.json(rows.map(({ id, title, updatedAt }) => ({ id, title, updatedAt })));
}

const CreateSchema = z.object({
  title: z.string().trim().min(1).max(80).default("Untitled resume"),
  from: z.enum(["blank", "sample", "copy", "import"]).default("blank"),
  copyOf: z.string().optional(),
  data: ResumeSchema.optional(), // used to import a guest-mode resume after signing up
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const parsed = CreateSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const { title, from, copyOf, data } = parsed.data;

  let content = from === "sample" ? sampleResume() : blankResume();
  if (from === "copy") {
    const source = copyOf ? await getResume(user.id, copyOf) : null;
    if (!source) return NextResponse.json({ error: "Resume to copy not found" }, { status: 404 });
    content = source.data;
  }
  if (from === "import") {
    if (!data) return NextResponse.json({ error: "No resume data" }, { status: 400 });
    content = data;
  }

  const id = await createResume(user.id, title, content);
  if (!id) return NextResponse.json({ error: `You can keep at most ${MAX_RESUMES} resumes` }, { status: 400 });
  return NextResponse.json({ id }, { status: 201 });
}
