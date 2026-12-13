"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authenticate, getAccountToken, signOut } from "@/lib/api";

export default function SignInPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const data = new FormData(event.currentTarget);
    try {
      await authenticate(mode, {
        email: String(data.get("email") ?? "").trim(),
        password: String(data.get("password") ?? ""),
        ...(mode === "signup" ? { name: String(data.get("name") ?? "").trim() } : {}),
      });
      window.location.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t sign in.");
      setPending(false);
    }
  }

  const signingUp = mode === "signup";
  const inputStyle = "mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base text-slate-950 focus-visible:outline-2 focus-visible:outline-indigo-700";

  return (
    <main className="grid min-h-dvh place-items-center bg-[#eef1fb] px-4 py-8 font-sans text-slate-950">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-5 inline-flex items-center gap-2 font-semibold text-indigo-950">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-indigo-700 text-white">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="2" y="5" width="13" height="14" rx="3" />
              <path d="m15 10 7-4v12l-7-4" />
            </svg>
          </span>
          Meeting Center
        </Link>
        <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="mb-5 text-2xl font-semibold tracking-tight">{signingUp ? "Create your account" : "Sign in to your workspace"}</h1>
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-[#edf0fa] p-1" aria-label="Account action" role="group">
            {(["signin", "signup"] as const).map((item) => (
              <button key={item} type="button" disabled={pending} aria-pressed={mode === item} onClick={() => { setMode(item); setError(""); }} className="rounded-lg px-2 py-2 text-sm font-semibold text-indigo-950 aria-pressed:bg-white aria-pressed:shadow-sm">
                {item === "signin" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>
          <form key={mode} onSubmit={submit} className="space-y-4">
            {signingUp && <label className="block text-sm font-medium">Display name<input name="name" required maxLength={100} autoComplete="name" className={inputStyle} /></label>}
            <label className="block text-sm font-medium">Email address<input type="email" name="email" required maxLength={254} autoComplete="username" className={inputStyle} /></label>
            <label className="block text-sm font-medium">Password<input type="password" name="password" required minLength={12} maxLength={128} autoComplete={signingUp ? "new-password" : "current-password"} aria-describedby={signingUp ? "password-help" : undefined} className={inputStyle} /></label>
            {signingUp && <p id="password-help" className="text-xs text-slate-600">Use at least 12 characters.</p>}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button disabled={pending} className="w-full rounded-xl bg-indigo-700 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-60">{pending ? "Please wait…" : signingUp ? "Create account" : "Sign in"}</button>
          </form>
          <button
            type="button"
            disabled={pending}
            className="mt-4 w-full rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-950 hover:bg-indigo-50 disabled:opacity-60"
            onClick={async () => {
              setError("");
              setPending(true);
              try {
                if (getAccountToken()) await signOut();
                window.location.replace("/");
              } catch (err) {
                setError(err instanceof Error ? err.message : "Couldn’t switch to the demo workspace.");
                setPending(false);
              }
            }}
          >
            Continue as demo user
          </button>
        </section>
      </div>
    </main>
  );
}
