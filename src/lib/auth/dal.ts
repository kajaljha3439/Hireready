/**
 * Data access layer: every server-side read/write goes through here, and
 * every function checks that the logged-in user owns the data.
 */
import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { and, desc, eq } from "drizzle-orm";
import { db, ensureSchema } from "../db";
import { resumes, resumeVersions, users } from "../db/schema";
import { ResumeSchema, type Resume } from "../resume/schema";
import { decrypt, SESSION_COOKIE } from "./session";

export const MAX_RESUMES = 20;
export const MAX_VERSIONS = 30;

/** The logged-in user, or null. Cached per request. */
export const getCurrentUser = cache(async () => {
  const session = await decrypt((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  await ensureSchema();
  const [user] = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.id, session.userId));
  return user ?? null;
});

export async function listResumes(userId: string) {
  await ensureSchema();
  return db
    .select({ id: resumes.id, title: resumes.title, data: resumes.data, updatedAt: resumes.updatedAt })
    .from(resumes)
    .where(eq(resumes.userId, userId))
    .orderBy(desc(resumes.updatedAt));
}

export async function getResume(userId: string, id: string) {
  await ensureSchema();
  const [row] = await db
    .select()
    .from(resumes)
    .where(and(eq(resumes.id, id), eq(resumes.userId, userId)));
  if (!row) return null;
  const parsed = ResumeSchema.safeParse(row.data);
  return parsed.success ? { ...row, data: parsed.data } : null;
}

export async function createResume(userId: string, title: string, data: Resume) {
  await ensureSchema();
  const count = (await db.select({ id: resumes.id }).from(resumes).where(eq(resumes.userId, userId))).length;
  if (count >= MAX_RESUMES) return null;
  const now = new Date();
  const id = crypto.randomUUID();
  await db.insert(resumes).values({ id, userId, title, data, createdAt: now, updatedAt: now });
  return id;
}

export async function updateResume(userId: string, id: string, patch: { title?: string; data?: Resume }) {
  await ensureSchema();
  const result = await db
    .update(resumes)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(resumes.id, id), eq(resumes.userId, userId)));
  return result.rowsAffected > 0;
}

export async function deleteResume(userId: string, id: string) {
  await ensureSchema();
  const result = await db.delete(resumes).where(and(eq(resumes.id, id), eq(resumes.userId, userId)));
  return result.rowsAffected > 0;
}

export async function listVersions(userId: string, resumeId: string) {
  if (!(await getResume(userId, resumeId))) return null;
  return db.select().from(resumeVersions).where(eq(resumeVersions.resumeId, resumeId)).orderBy(desc(resumeVersions.createdAt));
}

export async function saveVersion(userId: string, resumeId: string, label: string) {
  const resume = await getResume(userId, resumeId);
  if (!resume) return null;
  const existing = await listVersions(userId, resumeId);
  if (existing && existing.length >= MAX_VERSIONS) {
    // keep history bounded: drop the oldest snapshot
    await db.delete(resumeVersions).where(eq(resumeVersions.id, existing[existing.length - 1].id));
  }
  const id = crypto.randomUUID();
  await db.insert(resumeVersions).values({ id, resumeId, label, data: resume.data, createdAt: new Date() });
  return id;
}
