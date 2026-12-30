import "server-only";
import { mkdirSync } from "node:fs";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.DATABASE_URL ?? "file:data/app.db";
if (url.startsWith("file:")) mkdirSync("data", { recursive: true });

// Reuse one connection across hot reloads in development.
const g = globalThis as unknown as { __libsql?: Client; __schemaReady?: Promise<void> };
const client = (g.__libsql ??= createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN }));

export const db = drizzle(client, { schema });

/** Creates the tables on first use, so the app runs with zero setup. */
const DDL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS resumes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS resumes_user_idx ON resumes(user_id);
CREATE TABLE IF NOT EXISTS resume_versions (
  id TEXT PRIMARY KEY,
  resume_id TEXT NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS versions_resume_idx ON resume_versions(resume_id);
`;

export function ensureSchema(): Promise<void> {
  return (g.__schemaReady ??= client.executeMultiple(`PRAGMA foreign_keys = ON;${DDL}`).catch((e) => {
    g.__schemaReady = undefined;
    throw e;
  }));
}
