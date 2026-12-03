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
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" type="email" className="input transition-shadow focus:shadow-sm" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" type="password" className="input transition-shadow focus:shadow-sm" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="Enter your password" />
      </div>
      <Alert>{error}</Alert>
      <button type="submit" className="btn-primary w-full transition-transform hover:scale-[1.02]" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Log in</button>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-rose-700 hover:underline">Forgot password?</Link>
        <Link href="/register" className="text-rose-700 hover:underline">Create an account</Link>
      </div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="page max-w-4xl">
      <div className="fade-up overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-lg sm:grid sm:grid-cols-[1fr_400px]">
        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="h1 mb-2">Welcome back</h1>
            <p className="text-stone-600">Sign in to continue your beauty journey</p>
          </div>
          <Suspense><LoginForm /></Suspense>
        </div>
        <div className="relative hidden sm:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/portrait4.jpg" alt="Beauty portrait" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-900/85 via-stone-900/20 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 text-white">
            <p className="text-lg font-semibold">Your digital beauty mirror</p>
            <p className="mt-1 text-sm text-white/80">Try on makeup live, get shade matches and book trusted salons.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
