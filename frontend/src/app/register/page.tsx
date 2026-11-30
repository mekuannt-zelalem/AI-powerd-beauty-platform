"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Alert, Spinner } from "@/components/ui";
import { errorMessage } from "@/lib/api";

function RegisterForm() {
  const { register } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState({
    name: "", email: "", password: "", role: params.get("role") === "salon_owner" ? "salon_owner" : "user",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await register(form as { name: string; email: string; password: string; role: "user" | "salon_owner" });
      router.push(user.role === "salon_owner" ? "/owner" : "/try-on");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="label">I am a…</legend>
        {[["user", "Beauty lover"], ["salon_owner", "Salon owner"]].map(([value, label]) => (
          <button type="button" key={value} className={form.role === value ? "btn-primary" : "btn-secondary"} onClick={() => setForm({ ...form, role: value })} aria-pressed={form.role === value}>{label}</button>
        ))}
      </fieldset>
      <div>
        <label htmlFor="name" className="label">Full name</label>
        <input id="name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} autoComplete="name" />
      </div>
      <div>
        <label htmlFor="email" className="label">E-mail</label>
        <input id="email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} autoComplete="new-password" />
        <p className="mt-1 text-xs text-stone-500">At least 8 characters.</p>
      </div>
      <Alert>{error}</Alert>
      <button type="submit" className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Create account</button>
      <p className="text-center text-sm">Already registered? <Link href="/login" className="text-rose-700 hover:underline">Log in</Link></p>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <div className="page max-w-4xl">
      <div className="fade-up grid overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm sm:grid-cols-[1fr_400px]">
        <div className="p-6 sm:p-8">
          <h1 className="h1 mb-5">Create your account</h1>
          <Suspense><RegisterForm /></Suspense>
        </div>
        <div className="relative hidden sm:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/lipstick.jpg" alt="Makeup products" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-900/85 via-stone-900/20 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 text-white">
            <p className="text-lg font-semibold">Join Beauty AR</p>
            <p className="mt-1 text-sm text-white/80">Free forever. Your camera never leaves your device.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
