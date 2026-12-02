"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FolderPlus, Link2, Trash2, Wand2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import type { Collection, Look } from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/types";
import {
  Alert, EmptyState, Modal, PageHero, PageLoader, RequireAuth, Swatch,
} from "@/components/ui";

function LooksContent() {
  const [looks, setLooks] = useState<Look[] | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [filter, setFilter] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [shareLook, setShareLook] = useState<Look | null>(null);
  const [renamingCollection, setRenamingCollection] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const load = useCallback(async () => {
    try {
      const [l, c] = await Promise.all([
        api<{ looks: Look[] }>(`/looks${filter ? `?collectionId=${filter}` : ""}`),
        api<{ collections: Collection[] }>("/collections"),
      ]);
      setLooks(l.looks);
      setCollections(c.collections);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const createCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api("/collections", { method: "POST", body: { name: newName } });
      setNewName("");
      setNewOpen(false);
      load();
    } catch (err) { setError(errorMessage(err)); }
  };

  const deleteCollection = async (c: Collection) => {
    if (!window.confirm(`Delete collection "${c.name}"? Looks are kept.`)) return;
    await api(`/collections/${c.id}`, { method: "DELETE" }).catch((e) => setError(errorMessage(e)));
    if (filter === c.id) setFilter(null); else load();
  };

  const renameCollection = async (c: Collection) => {
    if (!renameValue.trim()) return;
    try {
      await api(`/collections/${c.id}`, { method: "PUT", body: { name: renameValue } });
      setRenamingCollection(null);
      setRenameValue("");
      load();
    } catch (e) { setError(errorMessage(e)); }
  };

  const toggleInCollection = async (look: Look, collectionId: number) => {
    const inIt = look.collection_ids.includes(collectionId);
    try {
      if (inIt) await api(`/collections/${collectionId}/looks/${look.id}`, { method: "DELETE" });
      else await api(`/collections/${collectionId}/looks`, { method: "POST", body: { lookId: look.id } });
      load();
    } catch (e) { setError(errorMessage(e)); }
  };

  const remove = async (look: Look) => {
    if (!window.confirm(`Delete "${look.name}"?`)) return;
    await api(`/looks/${look.id}`, { method: "DELETE" }).catch((e) => setError(errorMessage(e)));
    load();
  };

  const share = async (look: Look) => {
    try {
      const { shareToken } = await api<{ shareToken: string }>(`/looks/${look.id}/share`, { method: "POST" });
      setShareLook({ ...look, share_token: shareToken });
      load();
    } catch (e) { setError(errorMessage(e)); }
  };

  const shareUrl = shareLook?.share_token && typeof window !== "undefined" ? `${window.location.origin}/share/${shareLook.share_token}` : "";

  return (
    <div className="page">
      <PageHero
        title="My Looks"
        subtitle="Your saved looks and collections — share them or try them again anytime."
        image="/images/portrait3.jpg"
        imageAlt="Makeup look"
      >
        <Link href="/try-on" className="btn-primary"><Wand2 className="h-4 w-4" /> Create a new look</Link>
      </PageHero>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button type="button" className={filter === null ? "btn-primary" : "btn-secondary"} onClick={() => setFilter(null)}>All looks</button>
        {collections.map((c) => (
          <span key={c.id} className="inline-flex items-center">
            <button type="button" className={filter === c.id ? "btn-primary rounded-r-none" : "btn-secondary rounded-r-none"} onClick={() => setFilter(c.id)}>{c.name} <span className="text-xs opacity-70">{c.look_count}</span></button>
            <button type="button" className="btn-secondary rounded-l-none border-l-0 px-2" onClick={() => { setRenamingCollection(c.id); setRenameValue(c.name); }} aria-label={`Rename collection ${c.name}`}>
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
            </button>
            <button type="button" className="btn-secondary rounded-l-none border-l-0 px-2" onClick={() => deleteCollection(c)} aria-label={`Delete collection ${c.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
          </span>
        ))}
        <button type="button" className="btn-ghost" onClick={() => setNewOpen(true)}><FolderPlus className="h-4 w-4" /> New collection</button>
      </div>
      <Alert>{error}</Alert>
      <Alert kind="success">{notice}</Alert>
      {!looks ? <PageLoader /> : looks.length === 0 ? (
        <EmptyState title={filter ? "No looks in this collection yet" : "You have not saved any looks yet"}>
          <Link href="/try-on" className="btn-primary mt-3">Start trying on</Link>
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {looks.map((look) => (
            <div key={look.id} className="card overflow-hidden hover:shadow-lg transition-shadow duration-300">
              {look.snapshot_url ? (
                <img src={look.snapshot_url} alt={look.name} className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-28 items-center justify-center gap-2 bg-gradient-to-br from-rose-50 to-amber-50">
                  {look.items.map((i) => <Swatch key={i.productId} hex={i.shadeHex} size={34} label={i.name} />)}
                </div>
              )}
              <div className="space-y-3 p-4">
                <div>
                  <p className="font-semibold">{look.name}</p>
                  <p className="text-xs text-stone-500">
                    {new Date(look.created_at).toLocaleDateString()}
                    {look.face_shape && <span className="capitalize"> · {look.face_shape} face</span>}
                    {look.share_token && <span className="ml-1 chip bg-sky-100 text-sky-700">shared</span>}
                  </p>
                </div>
                <ul className="space-y-0.5 text-sm">
                  {look.items.map((i) => (
                    <li key={i.productId} className="flex items-center gap-2">
                      <Swatch hex={i.shadeHex} size={12} />
                      <span className="text-stone-500">{CATEGORY_LABELS[i.category]}:</span> {i.shadeName || i.name}
                      {!i.isActive && <span className="chip bg-stone-100 text-stone-500">discontinued</span>}
                    </li>
                  ))}
                </ul>
                {collections.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {collections.map((c) => (
                      <button key={c.id} type="button" onClick={() => toggleInCollection(look, c.id)} className={look.collection_ids.includes(c.id) ? "chip bg-rose-100 text-rose-700" : "chip bg-stone-100 text-stone-500 hover:bg-stone-200 transition-colors"}>
                        {look.collection_ids.includes(c.id) ? "✓ " : "+ "}{c.name}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <Link href={`/try-on?look=${look.id}`} className="btn-primary flex-1 py-1.5 text-xs transition-transform hover:scale-105">Try on</Link>
                  <button type="button" className="btn-secondary py-1.5 text-xs transition-transform hover:scale-105" onClick={() => share(look)}><Link2 className="h-3.5 w-3.5" /> Share</button>
                  <button type="button" className="btn-secondary py-1.5 text-xs transition-transform hover:scale-105" onClick={() => remove(look)} aria-label="Delete look"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New collection">
        <form onSubmit={createCollection} className="space-y-3">
          <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Wedding season" required maxLength={120} aria-label="Collection name" />
          <button type="submit" className="btn-primary w-full transition-transform hover:scale-105">Create</button>
        </form>
      </Modal>

      <Modal open={renamingCollection !== null} onClose={() => setRenamingCollection(null)} title="Rename collection">
        <form onSubmit={(e) => { e.preventDefault(); const c = collections.find((col) => col.id === renamingCollection); if (c) renameCollection(c); }} className="space-y-3">
          <input className="input" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} required maxLength={120} aria-label="Collection name" />
          <button type="submit" className="btn-primary w-full transition-transform hover:scale-105">Save</button>
        </form>
      </Modal>

      <Modal open={!!shareLook} onClose={() => setShareLook(null)} title={`Share “${shareLook?.name ?? ""}”`}>
        <p className="mb-2 text-sm text-stone-600">Anyone with this link can view the look and try it on. {shareLook?.snapshot_url ? "The attached snapshot is visible too." : "No photo is included."}</p>
        <input className="input" readOnly value={shareUrl} onFocus={(e) => e.target.select()} aria-label="Share link" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-primary transition-transform hover:scale-105" onClick={async () => { await navigator.clipboard?.writeText(shareUrl); setNotice("Link copied"); setShareLook(null); }}>Copy link</button>
          <button
            type="button"
            className="btn-secondary transition-transform hover:scale-105"
            onClick={async () => {
              if (!shareLook) return;
              await api(`/looks/${shareLook.id}/share`, { method: "DELETE" });
              setShareLook(null);
              setNotice("Share link revoked");
              load();
            }}
          >
            Revoke link
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default function LooksPage() {
  return <RequireAuth><LooksContent /></RequireAuth>;
}
