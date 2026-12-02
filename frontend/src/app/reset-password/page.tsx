"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { Alert, Spinner } from "@/components/ui";

function ResetForm() {
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) { setError("Passwords do not match"); return; }
    setBusy(true);
    setError(null);
    try {
      await api("/auth/reset-password", { method: "POST", body: { token: params.get("token") || "", password } });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) return <Alert kind="success">Password updated. <Link href="/login" className="underline">Log in</Link></Alert>;
  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <div>
        <label htmlFor="pw" className="label">New password</label>
        <input id="pw" type="password" className="input transition-shadow focus:shadow-sm" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="At least 8 characters" />
      </div>
      <div>
        <label htmlFor="pw2" className="label">Confirm password</label>
        <input id="pw2" type="password" className="input transition-shadow focus:shadow-sm" minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} required placeholder="Re-enter your password" />
      </div>
      <Alert>{error}</Alert>
      <button type="submit" className="btn-primary w-full transition-transform hover:scale-[1.02]" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Update password</button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="page max-w-md">
      <div className="mb-6 text-center">
        <h1 className="h1 mb-2">Choose a new password</h1>
        <p className="text-stone-600">Enter your new password below</p>
      </div>
      <Suspense><ResetForm /></Suspense>
    </div>
  );
}
