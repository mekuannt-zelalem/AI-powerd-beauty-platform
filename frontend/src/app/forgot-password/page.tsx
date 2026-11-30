"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { Alert, Spinner } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<{ message: string; resetLink?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setResult(await api("/auth/forgot-password", { method: "POST", body: { email } }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page max-w-md">
      <h1 className="h1 mb-5 text-center">Reset your password</h1>
      <form onSubmit={submit} className="card space-y-4 p-6">
        <div>
          <label htmlFor="email" className="label">E-mail</label>
          <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <Alert>{error}</Alert>
        {result && (
          <Alert kind="success">
            {result.message}
            {result.resetLink && (
              <span className="mt-1 block">Demo mode (no e-mail service): <a className="underline" href={result.resetLink}>open the reset link</a>.</span>
            )}
          </Alert>
        )}
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Send reset link</button>
      </form>
    </div>
  );
}
