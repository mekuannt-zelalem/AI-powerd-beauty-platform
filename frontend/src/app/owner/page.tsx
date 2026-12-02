"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, ImagePlus, Plus, Trash2 } from "lucide-react";
import { api, errorMessage, uploadImage } from "@/lib/api";
import { SERVICE_TYPES, type Salon, type Service, type StaffMember } from "@/lib/types";
import {
  Alert, EmptyState, Modal, PageLoader, RequireAuth, SalonImage, Spinner, StatusBadge, formatPrice, titleCase,
} from "@/components/ui";

const emptySalon = {
  name: "", description: "", address: "", area: "", city: "Dilla", phone: "", email: "", coverUrl: "", openingHours: "",
};

function SalonForm({ salon, onSaved }: { salon: Salon | null; onSaved: (s: Salon) => void }) {
  const [form, setForm] = useState(emptySalon);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    if (salon) {
      setForm({
        name: salon.name, description: salon.description || "", address: salon.address || "", area: salon.area || "", city: salon.city,
        phone: salon.phone || "", email: salon.email || "", coverUrl: salon.cover_url || "", openingHours: salon.opening_hours || "",
      });
    }
  }, [salon]);

  const set = (k: keyof typeof emptySalon) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const uploadCover = async (file: File) => {
    try {
      setForm({ ...form, coverUrl: await uploadImage(file, "salons") });
    } catch (e) { setError(errorMessage(e)); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const body = { ...form, coverUrl: form.coverUrl || null };
      const r = salon
        ? await api<{ salon: Salon }>(`/salons/${salon.id}`, { method: "PUT", body })
        : await api<{ salon: Salon }>("/salons", { method: "POST", body });
      setOk(salon ? "Profile updated" : "Salon created. An administrator will review and approve it.");
      onSaved(r.salon);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="s-name">Salon name</label>
        <input id="s-name" className="input" value={form.name} onChange={set("name")} required minLength={2} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="s-desc">Description</label>
        <textarea id="s-desc" className="input" rows={3} value={form.description} onChange={set("description")} />
      </div>
      <div><label className="label" htmlFor="s-addr">Address</label><input id="s-addr" className="input" value={form.address} onChange={set("address")} /></div>
      <div><label className="label" htmlFor="s-area">Area / neighbourhood</label><input id="s-area" className="input" value={form.area} onChange={set("area")} /></div>
      <div><label className="label" htmlFor="s-city">City</label><input id="s-city" className="input" value={form.city} onChange={set("city")} /></div>
      <div><label className="label" htmlFor="s-phone">Phone</label><input id="s-phone" className="input" value={form.phone} onChange={set("phone")} /></div>
      <div><label className="label" htmlFor="s-email">E-mail</label><input id="s-email" type="email" className="input" value={form.email} onChange={set("email")} /></div>
      <div><label className="label" htmlFor="s-hours">Opening hours</label><input id="s-hours" className="input" value={form.openingHours} onChange={set("openingHours")} placeholder="Mon–Sat 08:00–19:00" /></div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="s-cover">Cover photo</label>
        <div className="flex gap-2">
          <input id="s-cover" className="input" value={form.coverUrl} onChange={set("coverUrl")} placeholder="https://… or upload" />
          <label className="btn-secondary cursor-pointer"><ImagePlus className="h-4 w-4" /> Upload<input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])} /></label>
        </div>
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Alert>{error}</Alert>
        <Alert kind="success">{ok}</Alert>
        <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} {salon ? "Save profile" : "Create salon"}</button>
      </div>
    </form>
  );
}

function ServicesEditor({ salon, reload }: { salon: Salon; reload: () => void }) {
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const body = {
      name: editing.name, type: editing.type, price: Number(editing.price), durationMin: Number(editing.duration_min), description: editing.description || null,
    };
    try {
      if (editing.id) await api(`/salons/${salon.id}/services/${editing.id}`, { method: "PUT", body });
      else await api(`/salons/${salon.id}/services`, { method: "POST", body });
      setEditing(null);
      reload();
    } catch (err) { setError(errorMessage(err)); }
  };

  const remove = async (s: Service) => {
    if (!window.confirm(`Remove "${s.name}"?`)) return;
    await api(`/salons/${salon.id}/services/${s.id}`, { method: "DELETE" }).catch((e) => setError(errorMessage(e)));
    reload();
  };

  const active = (salon.services || []).filter((s) => s.is_active);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Services & prices</h2>
        <button type="button" className="btn-primary py-1.5 transition-transform hover:scale-105" onClick={() => { setError(null); setEditing({ type: "hair", duration_min: 60 }); }}><Plus className="h-4 w-4" /> Add service</button>
      </div>
      {active.length === 0 ? <p className="text-sm text-stone-500">Add at least one service so customers can book.</p> : (
        <table className="w-full text-sm">
          <thead><tr className="text-left text-stone-500"><th className="py-1">Service</th><th>Type</th><th>Duration</th><th>Price</th><th /></tr></thead>
          <tbody>
            {active.map((s) => (
              <tr key={s.id} className="border-t border-stone-100 hover:bg-stone-50 transition-colors">
                <td className="py-2 font-medium">{s.name}</td>
                <td>{titleCase(s.type)}</td>
                <td>{s.duration_min} min</td>
                <td>{formatPrice(s.price)}</td>
                <td className="text-right">
                  <button type="button" className="btn-ghost px-2 py-1 text-xs transition-transform hover:scale-105" onClick={() => { setError(null); setEditing(s); }}>Edit</button>
                  <button type="button" className="btn-ghost px-2 py-1 text-xs text-red-600 transition-transform hover:scale-105" onClick={() => remove(s)} aria-label={`Remove ${s.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit service" : "Add service"}>
        {editing && (
          <form onSubmit={save} className="space-y-3">
            <div><label className="label" htmlFor="sv-name">Name</label><input id="sv-name" className="input" value={editing.name || ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required minLength={2} /></div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="label" htmlFor="sv-type">Type</label>
                <select id="sv-type" className="input" value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as Service["type"] })}>
                  {SERVICE_TYPES.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
                </select>
              </div>
              <div><label className="label" htmlFor="sv-price">Price (ETB)</label><input id="sv-price" type="number" min={0} className="input" value={editing.price ?? ""} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} required /></div>
              <div><label className="label" htmlFor="sv-dur">Minutes</label><input id="sv-dur" type="number" min={5} className="input" value={editing.duration_min ?? 60} onChange={(e) => setEditing({ ...editing, duration_min: Number(e.target.value) })} required /></div>
            </div>
            <div><label className="label" htmlFor="sv-desc">Description</label><input id="sv-desc" className="input" value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
            <Alert>{error}</Alert>
            <button type="submit" className="btn-primary w-full transition-transform hover:scale-105">Save</button>
          </form>
        )}
      </Modal>
    </div>
  );
}

function PortfolioEditor({ salon, reload }: { salon: Salon; reload: () => void }) {
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api(`/salons/${salon.id}/portfolio`, { method: "POST", body: { url, caption: caption || null } });
      setUrl(""); setCaption("");
      reload();
    } catch (err) { setError(errorMessage(err)); }
  };

  const upload = async (file: File) => {
    setBusy(true);
    try { setUrl(await uploadImage(file, "salons")); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold">Portfolio</h2>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(salon.portfolio || []).map((img) => (
          <div key={img.id} className="group relative">
            <SalonImage url={img.url} seed={`${img.id}${img.caption}`} label={img.caption || ""} className="aspect-square w-full rounded-xl transition-transform group-hover:scale-105" />
            <button type="button" className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-red-600 shadow opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Remove photo" onClick={async () => { await api(`/salons/${salon.id}/portfolio/${img.id}`, { method: "DELETE" }); reload(); }}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
        <input className="input" placeholder="Image URL" value={url} onChange={(e) => setUrl(e.target.value)} required type="url" aria-label="Image URL" />
        <label className="btn-secondary cursor-pointer whitespace-nowrap transition-transform hover:scale-105">{busy ? <Spinner className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />} Upload<input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
        <input className="input" placeholder="Caption" value={caption} onChange={(e) => setCaption(e.target.value)} aria-label="Caption" />
        <button type="submit" className="btn-primary whitespace-nowrap transition-transform hover:scale-105">Add photo</button>
      </form>
      <div className="mt-2"><Alert>{error}</Alert></div>
    </div>
  );
}

function StaffEditor({ salon, reload }: { salon: Salon; reload: () => void }) {
  const [editing, setEditing] = useState<Partial<StaffMember> | null>(null);
  const [specText, setSpecText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const openEdit = (s: StaffMember | null) => {
    setSpecText(s?.specialties?.join(", ") || "");
    setEditing(s ? { ...s } : { is_active: true });
    setError(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const body = {
      name: editing.name,
      title: editing.title || null,
      bio: editing.bio || null,
      photoUrl: editing.photo_url || null,
      specialties: specText.split(",").map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing.id) await api(`/salons/${salon.id}/staff/${editing.id}`, { method: "PUT", body });
      else await api(`/salons/${salon.id}/staff`, { method: "POST", body });
      setEditing(null);
      reload();
    } catch (err) { setError(errorMessage(err)); }
  };

  const remove = async (s: StaffMember) => {
    if (!window.confirm(`Remove ${s.name} from your team?`)) return;
    await api(`/salons/${salon.id}/staff/${s.id}`, { method: "DELETE" }).catch((e) => setError(errorMessage(e)));
    reload();
  };

  const active = (salon.staff || []).filter((s) => s.is_active);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Our team</h2>
        <button type="button" className="btn-primary py-1.5 transition-transform hover:scale-105" onClick={() => openEdit(null)}><Plus className="h-4 w-4" /> Add staff</button>
      </div>
      {active.length === 0 ? <p className="text-sm text-stone-500">Introduce your stylists and therapists so customers know who will serve them.</p> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {active.map((s) => (
            <li key={s.id} className="flex items-start gap-3 rounded-xl border border-stone-200 p-3 hover:shadow-sm transition-shadow">
              {s.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.photo_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-100 text-lg font-semibold text-rose-700">{s.name.charAt(0)}</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{s.name}{s.title && <span className="ml-1 text-xs font-normal text-stone-500">· {s.title}</span>}</p>
                {s.specialties?.length > 0 && <p className="text-xs text-stone-500">{s.specialties.join(", ")}</p>}
                {s.bio && <p className="mt-0.5 line-clamp-2 text-xs text-stone-500">{s.bio}</p>}
                <div className="mt-1 flex gap-2">
                  <button type="button" className="btn-ghost px-2 py-0.5 text-xs transition-transform hover:scale-105" onClick={() => openEdit(s)}>Edit</button>
                  <button type="button" className="btn-ghost px-2 py-0.5 text-xs text-red-600 transition-transform hover:scale-105" onClick={() => remove(s)} aria-label={`Remove ${s.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit staff member" : "Add staff member"}>
        {editing && (
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label" htmlFor="st-name">Name</label><input id="st-name" className="input" value={editing.name || ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required minLength={2} /></div>
              <div><label className="label" htmlFor="st-title">Title</label><input id="st-title" className="input" placeholder="Senior stylist" value={editing.title || ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></div>
            </div>
            <div>
              <label className="label" htmlFor="st-photo">Photo URL</label>
              <div className="flex gap-2">
                <input id="st-photo" className="input" value={editing.photo_url || ""} onChange={(e) => setEditing({ ...editing, photo_url: e.target.value })} placeholder="https://…" />
                <label className="btn-secondary cursor-pointer whitespace-nowrap transition-transform hover:scale-105"><ImagePlus className="h-4 w-4" /> Upload<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setEditing({ ...editing, photo_url: await uploadImage(f, "salons") }); } catch (err) { setError(errorMessage(err)); } }} /></label>
              </div>
            </div>
            <div><label className="label" htmlFor="st-spec">Specialties (comma separated)</label><input id="st-spec" className="input" value={specText} onChange={(e) => setSpecText(e.target.value)} placeholder="Braids, Colour, Bridal" /></div>
            <div><label className="label" htmlFor="st-bio">Short bio</label><textarea id="st-bio" className="input" rows={3} value={editing.bio || ""} onChange={(e) => setEditing({ ...editing, bio: e.target.value })} /></div>
            <Alert>{error}</Alert>
            <button type="submit" className="btn-primary w-full transition-transform hover:scale-105">Save</button>
          </form>
        )}
      </Modal>
    </div>
  );
}

function OwnerDashboard() {
  const [salons, setSalons] = useState<Salon[] | null>(null);
  const [selected, setSelected] = useState<Salon | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSalon = useCallback(async (id: number) => {
    const r = await api<{ salon: Salon }>(`/salons/${id}`);
    setSelected(r.salon);
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await api<{ salons: Salon[] }>("/salons/mine");
      setSalons(r.salons);
      if (r.salons.length) await loadSalon(selected?.id && r.salons.some((s) => s.id === selected.id) ? selected.id : r.salons[0].id);
    } catch (e) { setError(errorMessage(e)); }
  }, [loadSalon, selected?.id]);

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!salons) return <PageLoader />;

  return (
    <div className="page">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="h1">My Salon</h1>
          <p className="text-sm text-stone-600">Manage your profile, services and portfolio.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/owner/appointments" className="btn-primary transition-transform hover:scale-105">Appointment requests</Link>
          <button type="button" className="btn-secondary transition-transform hover:scale-105" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New salon</button>
        </div>
      </div>
      <Alert>{error}</Alert>
      {salons.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {salons.map((s) => (
            <button key={s.id} type="button" className={selected?.id === s.id ? "btn-primary transition-transform hover:scale-105" : "btn-secondary transition-transform hover:scale-105"} onClick={() => loadSalon(s.id)}>{s.name}</button>
          ))}
        </div>
      )}
      {salons.length === 0 && !creating && (
        <EmptyState title="You have not created a salon profile yet">
          <button type="button" className="btn-primary mt-3 transition-transform hover:scale-105" onClick={() => setCreating(true)}>Create salon profile</button>
        </EmptyState>
      )}
      {creating && (
        <div className="card mb-5 p-5">
          <h2 className="mb-3 text-lg font-semibold">New salon</h2>
          <SalonForm salon={null} onSaved={(s) => { setCreating(false); setSalons((prev) => [...(prev || []), s]); loadSalon(s.id); }} />
        </div>
      )}
      {selected && (
        <div className="space-y-5">
          <div className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">Profile</h2>
                <StatusBadge status={selected.status} />
              </div>
              <Link href={`/salons/${selected.id}`} className="btn-ghost text-sm transition-transform hover:scale-105"><ExternalLink className="h-4 w-4" /> View public page</Link>
            </div>
            {selected.status === "pending" && <div className="mb-3"><Alert kind="info">Your salon is waiting for administrator approval. It will appear in the directory once approved.</Alert></div>}
            {selected.status === "suspended" && <div className="mb-3"><Alert kind="warning">Your salon is suspended and hidden from the directory. Contact the administrator.</Alert></div>}
            <SalonForm salon={selected} onSaved={() => load()} />
          </div>
          <div className="card p-5 hover:shadow-lg transition-shadow"><ServicesEditor salon={selected} reload={() => loadSalon(selected.id)} /></div>
          <div className="card p-5 hover:shadow-lg transition-shadow"><StaffEditor salon={selected} reload={() => loadSalon(selected.id)} /></div>
          <div className="card p-5 hover:shadow-lg transition-shadow"><PortfolioEditor salon={selected} reload={() => loadSalon(selected.id)} /></div>
        </div>
      )}
    </div>
  );
}

export default function OwnerPage() {
  return <RequireAuth roles={["salon_owner"]}><OwnerDashboard /></RequireAuth>;
}
