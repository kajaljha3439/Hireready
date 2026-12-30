"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, ensureSchema } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createSession, deleteSession } from "@/lib/auth/session";
import { createResume } from "@/lib/auth/dal";
import { sampleResume } from "@/lib/resume/sample";
import { rateLimit } from "@/lib/ratelimit";
import { headers } from "next/headers";

export type AuthState = { error?: string; fields?: { name?: string; email?: string } } | undefined;

const SignupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().max(120).pipe(z.email("Enter a valid email")),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});
const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email")),
  password: z.string().min(1, "Enter your password"),
});

async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function signup(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = SignupSchema.safeParse(Object.fromEntries(form));
  const fields = { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  if (!rateLimit(`signup:${await clientKey()}`, 10, 60 * 60 * 1000)) return { error: "Too many attempts. Try again later.", fields };

  await ensureSchema();
  const { name, email, password } = parsed.data;
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) return { error: "An account with this email already exists. Log in instead.", fields };

  const id = crypto.randomUUID();
  await db.insert(users).values({ id, name, email, passwordHash: await bcrypt.hash(password, 10), createdAt: new Date() });
  await createResume(id, "My first resume", sampleResume());
  await createSession(id);
  redirect("/dashboard");
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(form));
  const fields = { email: String(form.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  if (!rateLimit(`login:${await clientKey()}`, 20, 15 * 60 * 1000)) return { error: "Too many attempts. Try again in 15 minutes.", fields };

  await ensureSchema();
  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email));
  // Same message for "no such user" and "wrong password", so attackers can't discover emails.
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return { error: "Incorrect email or password.", fields };
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
