"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Trash2, UserRound } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { tokenStore } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { Alert, PageHero, PageLoader, RequireAuth, Spinner } from "@/components/ui";

function SettingsContent() {
  const { user } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmNext, setConfirmNext] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => { if (user) setName(user.name); }, [user]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try { await fn(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(null); }
  };

  const saveName = (e: React.FormEvent) => run("name", async () => {
    e.preventDefault();
    await api("/auth/me", { method: "PATCH", body: { name } });
    setNotice("Name updated.");
    window.location.reload();
  });

  const changePassword = (e: React.FormEvent) => run("pw", async () => {
    e.preventDefault();
    if (next !== confirmNext) throw new Error("New passwords do not match");
    await api("/auth/change-password", { method: "POST", body: { currentPassword: current, newPassword: next } });
    setCurrent(""); setNext(""); setConfirmNext("");
    setNotice("Password changed.");
  });

  const deleteAccount = () => run("delete", async () => {
    if (!window.confirm("Delete your account? Your looks, reviews and appointments will be removed from public view. This cannot be undone.")) return;
    await api("/auth/me", { method: "DELETE" });
    tokenStore.clear();
    router.push("/");
  });

  if (!user) return <PageLoader />;

  return (
    <div className="page max-w-2xl">
      <PageHero title="Account settings" subtitle="Manage your profile, password and privacy." image="/images/portrait2.jpg" imageAlt="Portrait" />

      <div className="space-y-5">
        <section className="card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><UserRound className="h-5 w-5 text-rose-600" /> Profile</h2>
          <form onSubmit={saveName} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="label" htmlFor="set-name">Full name</label>
              <input id="set-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
            </div>
            <button type="submit" className="btn-primary" disabled={busy === "name" || name === user.name}>{busy === "name" && <Spinner className="h-4 w-4" />} Save</button>
          </form>
          <p className="mt-2 text-xs text-stone-500">Signed in as <strong>{user.email}</strong> · {user.role.replace("_", " ")}</p>
        </section>

        <section className="card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><KeyRound className="h-5 w-5 text-rose-600" /> Change password</h2>
          <form onSubmit={changePassword} className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="cur-pw">Current password</label>
              <input id="cur-pw" type="password" className="input" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
            </div>
            <div>
              <label className="label" htmlFor="new-pw">New password</label>
              <input id="new-pw" type="password" className="input" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} autoComplete="new-password" />
            </div>
            <div>
              <label className="label" htmlFor="cnf-pw">Confirm new</label>
              <input id="cnf-pw" type="password" className="input" value={confirmNext} onChange={(e) => setConfirmNext(e.target.value)} required minLength={8} autoComplete="new-password" />
            </div>
            <div className="sm:col-span-3">
              <button type="submit" className="btn-secondary" disabled={busy === "pw" || !current || !next}>{busy === "pw" && <Spinner className="h-4 w-4" />} Update password</button>
            </div>
          </form>
        </section>

        <section className="card border-red-200 p-5">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-red-700"><Trash2 className="h-5 w-5" /> Danger zone</h2>
          <p className="mb-3 text-sm text-stone-600">Deleting your account signs you out everywhere and hides your profile and shared looks.</p>
          <button type="button" className="btn-danger" onClick={deleteAccount} disabled={busy === "delete"}>
            {busy === "delete" ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />} Delete my account
          </button>
        </section>
      </div>

      <div className="mt-4"><Alert>{error}</Alert><Alert kind="success">{notice}</Alert></div>
    </div>
  );
}

export default function SettingsPage() {
  return <RequireAuth><SettingsContent /></RequireAuth>;
}
