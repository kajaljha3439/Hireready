import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, listVersions, saveVersion } from "@/lib/auth/dal";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const versions = await listVersions(user.id, (await params).id);
  if (!versions) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(versions.map((v) => ({ id: v.id, label: v.label, createdAt: v.createdAt, data: v.data })));
}

/** Save a named snapshot ("Before tailoring for Google"). */
export async function POST(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const body = z.object({ label: z.string().trim().min(1).max(80) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Give the version a name" }, { status: 400 });
  const id = await saveVersion(user.id, (await params).id, body.data.label);
  if (!id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ id }, { status: 201 });
}
