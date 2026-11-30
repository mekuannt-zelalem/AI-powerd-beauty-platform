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
        <input id="pw" type="password" className="input" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      <div>
        <label htmlFor="pw2" className="label">Confirm password</label>
        <input id="pw2" type="password" className="input" minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      </div>
      <Alert>{error}</Alert>
      <button type="submit" className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Update password</button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="page max-w-md">
      <h1 className="h1 mb-5 text-center">Choose a new password</h1>
      <Suspense><ResetForm /></Suspense>
    </div>
  );
}
