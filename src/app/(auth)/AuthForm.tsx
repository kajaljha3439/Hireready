"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthState } from "@/app/actions/auth";

export function AuthForm({ kind }: { kind: "login" | "signup" }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(kind === "login" ? login : signup, undefined);
  const isSignup = kind === "signup";
  return (
    <form action={action} className="card w-full space-y-4 p-6 shadow-xl shadow-slate-900/5">
      <div>
        <h1 className="text-2xl font-bold">{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {isSignup ? "Save resumes, versions and tailored copies for every job." : "Log in to continue editing your resumes."}
        </p>
      </div>
      {isSignup && (
        <label className="block">
          <span className="label">Name</span>
          <input name="name" required minLength={2} defaultValue={state?.fields?.name} className="input" autoComplete="name" />
        </label>
      )}
      <label className="block">
        <span className="label">Email</span>
        <input name="email" type="email" required defaultValue={state?.fields?.email} className="input" autoComplete="email" />
      </label>
      <label className="block">
        <span className="label">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={isSignup ? 8 : 1}
          className="input"
          autoComplete={isSignup ? "new-password" : "current-password"}
        />
        {isSignup && <span className="mt-1 block text-xs text-slate-500">At least 8 characters</span>}
      </label>
      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn-primary w-full py-2.5" disabled={pending}>
        {pending ? "Please wait…" : isSignup ? "Create account" : "Log in"}
      </button>
      <p className="text-center text-sm text-slate-500">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-indigo-600 hover:underline">
              Log in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href="/signup" className="font-medium text-indigo-600 hover:underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
