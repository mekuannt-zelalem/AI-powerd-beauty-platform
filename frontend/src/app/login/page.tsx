"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Alert, Spinner } from "@/components/ui";
import { errorMessage } from "@/lib/api";

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await login(email, password);
      const next = params.get("next");
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
      router.push(safeNext || (user.role === "admin" ? "/admin" : user.role === "salon_owner" ? "/owner" : "/try-on"));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <div>
        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
      </div>
      <Alert>{error}</Alert>
      <button type="submit" className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Log in</button>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-rose-700 hover:underline">Forgot password?</Link>
        <Link href="/register" className="text-rose-700 hover:underline">Create an account</Link>
      </div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="page max-w-md">
      <h1 className="h1 mb-5 text-center">Welcome back</h1>
      <Suspense><LoginForm /></Suspense>
      <div className="mt-4 rounded-xl border border-dashed border-stone-300 p-3 text-xs text-stone-500">
        <p className="font-medium text-stone-600">Demo accounts (password: Password123!)</p>
        <p>user@beautyar.et · owner@beautyar.et · admin@beautyar.et</p>
      </div>
    </div>
  );
}
