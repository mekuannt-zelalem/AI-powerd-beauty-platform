"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { clsx } from "clsx";
import { api, errorMessage, uploadImage } from "@/lib/api";
import {
  CATEGORIES, CATEGORY_LABELS, FACE_SHAPES, SKIN_TONES, SKIN_TONE_LABELS, type Product, type Salon, type User,
} from "@/lib/types";
import {
  Alert, Modal, PageLoader, RequireAuth, StatusBadge, Swatch, formatPrice, titleCase,
} from "@/components/ui";

type Tab = "overview" | "products" | "rules" | "salons" | "users";

interface Rule {
  id: number; face_shape: string | null; skin_tone: string | null; item_type: string; category: string | null; value: string;
  reason: string | null; product_id: number | null; product_name: string | null; shade_hex: string | null; priority: number; is_active: boolean;
}

function Overview() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  useEffect(() => { api<{ stats: Record<string, number> }>("/admin/stats").then((r) => setStats(r.stats)).catch(() => undefined); }, []);
  if (!stats) return <PageLoader />;

  const statIcons: Record<string, string> = {
    users: "👥",
    approved_salons: "🏪",
    pending_salons: "⏳",
    products: "💄",
    looks: "✨",
    appointments: "📅",
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Object.entries(stats).map(([k, v]) => (
          <div key={k} className="card p-4 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">{statIcons[k] || "📊"}</span>
              <p className="text-xs uppercase tracking-wide text-stone-500">{titleCase(k)}</p>
            </div>
            <p className="text-2xl font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <div className="card p-4">
        <h3 className="font-semibold mb-2">Quick Stats</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-stone-500">Active Users</p>
            <p className="text-lg font-semibold">{stats.users || 0}</p>
          </div>
          <div>
            <p className="text-stone-500">Approved Salons</p>
            <p className="text-lg font-semibold">{stats.approved_salons || 0}</p>
          </div>
          <div>
            <p className="text-stone-500">Total Products</p>
            <p className="text-lg font-semibold">{stats.products || 0}</p>
          </div>
          <div>
            <p className="text-stone-500">Saved Looks</p>
            <p className="text-lg font-semibold">{stats.looks || 0}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const emptyProduct = { name: "", category: "lipstick", brand: "", shadeName: "", shadeHex: "#B5162B", style: "", imageUrl: "", price: "", description: "" };

function Products() {
  const [items, setItems] = useState<Product[] | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [editing, setEditing] = useState<(typeof emptyProduct & { id?: number; isActive?: boolean }) | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    const p = new URLSearchParams({ includeInactive: "true" });
    if (q) p.set("q", q);
    if (cat) p.set("category", cat);
    api<{ products: Product[] }>(`/products?${p}`).then((r) => setItems(r.products)).catch((e) => setError(errorMessage(e)));
  }, [q, cat]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    const body = {
      name: editing.name, category: editing.category, brand: editing.brand || null, shadeName: editing.shadeName || null,
      shadeHex: editing.shadeHex.toUpperCase(), style: editing.style || null, imageUrl: editing.imageUrl || null,
      price: editing.price === "" ? null : Number(editing.price), description: editing.description || null,
      ...(editing.isActive !== undefined ? { isActive: editing.isActive } : {}),
    };
    try {
      if (editing.id) await api(`/products/${editing.id}`, { method: "PUT", body });
      else await api("/products", { method: "POST", body });
      setEditing(null);
      load();
    } catch (err) { setError(errorMessage(err)); }
  };

  const toggle = async (p: Product) => {
    await api(`/products/${p.id}`, { method: "PUT", body: { isActive: !p.is_active } }).catch((e) => setError(errorMessage(e)));
    load();
  };

  const upload = async (file: File) => {
    if (!editing) return;
    try { setEditing({ ...editing, imageUrl: await uploadImage(file, "products") }); } catch (e) { setError(`${errorMessage(e)} – your form data is kept, try again.`); }
  };

  return (
    <div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" /><input className="input pl-9" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" /></div>
        <select className="input sm:w-44" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}</select>
        <button type="button" className="btn-primary transition-transform hover:scale-105" onClick={() => { setError(null); setEditing({ ...emptyProduct }); }}><Plus className="h-4 w-4" /> Add product</button>
      </div>
      <Alert>{error}</Alert>
      {!items ? <PageLoader /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-stone-50 text-left text-stone-500"><tr><th className="p-2">Shade</th><th>Name</th><th>Category</th><th>Style</th><th>Price</th><th>Status</th><th /></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className={clsx("border-t border-stone-100 hover:bg-stone-50 transition-colors", !p.is_active && "opacity-50")}>
                  <td className="p-2"><Swatch hex={p.shade_hex} size={22} /></td>
                  <td><span className="font-medium">{p.name}</span><span className="block text-xs text-stone-500">{p.shade_name} · {p.brand}</span></td>
                  <td>{CATEGORY_LABELS[p.category]}</td>
                  <td>{p.style ? titleCase(p.style) : "–"}</td>
                  <td>{formatPrice(p.price)}</td>
                  <td>{p.is_active ? <span className="chip bg-emerald-100 text-emerald-700">active</span> : <span className="chip bg-stone-200 text-stone-600">inactive</span>}</td>
                  <td className="whitespace-nowrap text-right">
                    <button type="button" className="btn-ghost px-2 py-1 text-xs transition-transform hover:scale-105" onClick={() => {
                      setError(null);
                      setEditing({
                        id: p.id, name: p.name, category: p.category, brand: p.brand || "", shadeName: p.shade_name || "", shadeHex: p.shade_hex, style: p.style || "",
                        imageUrl: p.image_url || "", price: p.price == null ? "" : String(p.price), description: p.description || "", isActive: p.is_active,
                      });
                    }}>Edit</button>
                    <button type="button" className="btn-ghost px-2 py-1 text-xs transition-transform hover:scale-105" onClick={() => toggle(p)}>{p.is_active ? "Deactivate" : "Activate"}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit product" : "Add product"} wide>
        {editing && (
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="p-name">Name</label><input id="p-name" className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required minLength={2} /></div>
            <div><label className="label" htmlFor="p-cat">Category</label><select id="p-cat" className="input" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}</select></div>
            <div><label className="label" htmlFor="p-brand">Brand</label><input id="p-brand" className="input" value={editing.brand} onChange={(e) => setEditing({ ...editing, brand: e.target.value })} /></div>
            <div><label className="label" htmlFor="p-shade">Shade name</label><input id="p-shade" className="input" value={editing.shadeName} onChange={(e) => setEditing({ ...editing, shadeName: e.target.value })} /></div>
            <div>
              <label className="label" htmlFor="p-hex">Shade color</label>
              <div className="flex gap-2"><input type="color" className="h-10 w-12 rounded border" value={editing.shadeHex} onChange={(e) => setEditing({ ...editing, shadeHex: e.target.value })} aria-label="Pick color" /><input id="p-hex" className="input" value={editing.shadeHex} onChange={(e) => setEditing({ ...editing, shadeHex: e.target.value })} pattern="#[0-9A-Fa-f]{6}" required /></div>
            </div>
            <div>
              <label className="label" htmlFor="p-style">AR style</label>
              <input id="p-style" className="input" list="styles" value={editing.style} onChange={(e) => setEditing({ ...editing, style: e.target.value })} placeholder="e.g. round, cat-eye, hoop, arched" />
              <datalist id="styles">{["natural", "arched", "straight", "bold", "round", "rectangle", "square", "cat-eye", "aviator", "browline", "stud", "hoop", "hoop-large", "drop", "cross", "chandelier"].map((s) => <option key={s} value={s} />)}</datalist>
            </div>
            <div><label className="label" htmlFor="p-price">Price (ETB)</label><input id="p-price" type="number" min={0} step="0.01" className="input" value={editing.price} onChange={(e) => setEditing({ ...editing, price: e.target.value })} /></div>
            <div>
              <label className="label" htmlFor="p-img">Image</label>
              <div className="flex gap-2"><input id="p-img" className="input" value={editing.imageUrl} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} placeholder="https://…" /><label className="btn-secondary cursor-pointer transition-transform hover:scale-105">Upload<input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label></div>
            </div>
            <div className="sm:col-span-2"><label className="label" htmlFor="p-desc">Description</label><textarea id="p-desc" className="input" rows={2} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
            <div className="space-y-2 sm:col-span-2"><Alert>{error}</Alert><button type="submit" className="btn-primary transition-transform hover:scale-105">Save product</button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}

const emptyRule = { faceShape: "", skinTone: "", itemType: "makeup", category: "", value: "", reason: "", productId: "", priority: "3" };

function Rules() {
  const [rules, setRules] = useState<Rule[] | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<(typeof emptyRule & { id?: number }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const load = useCallback(() => {
    api<{ rules: Rule[] }>("/rules").then((r) => setRules(r.rules)).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(() => { load(); api<{ products: Product[] }>("/products").then((r) => setProducts(r.products)).catch(() => undefined); }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    const body = {
      faceShape: editing.faceShape || null, skinTone: editing.skinTone || null, itemType: editing.itemType, category: editing.category || null,
      value: editing.value, reason: editing.reason || null, productId: editing.productId ? Number(editing.productId) : null, priority: Number(editing.priority),
    };
    try {
      if (editing.id) await api(`/rules/${editing.id}`, { method: "PUT", body });
      else await api("/rules", { method: "POST", body });
      setEditing(null);
      load();
    } catch (err) { setError(errorMessage(err)); }
  };

  const toggle = async (r: Rule) => { await api(`/rules/${r.id}`, { method: "PUT", body: { isActive: !r.is_active } }); load(); };
  const remove = async (r: Rule) => { if (window.confirm("Delete this rule?")) { await api(`/rules/${r.id}`, { method: "DELETE" }); load(); } };

  const shown = (rules || []).filter((r) => !filter || r.face_shape === filter || r.skin_tone === filter);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <select className="input w-52" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter rules">
          <option value="">All rules</option>
          <optgroup label="Face shape">{FACE_SHAPES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</optgroup>
          <optgroup label="Skin tone">{SKIN_TONES.map((s) => <option key={s} value={s}>{SKIN_TONE_LABELS[s]}</option>)}</optgroup>
        </select>
        <button type="button" className="btn-primary" onClick={() => { setError(null); setEditing({ ...emptyRule }); }}><Plus className="h-4 w-4" /> Add rule</button>
      </div>
      <Alert>{error}</Alert>
      {!rules ? <PageLoader /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-stone-50 text-left text-stone-500"><tr><th className="p-2">Face shape</th><th>Skin tone</th><th>Type</th><th>Recommendation</th><th>Product</th><th>Priority</th><th /></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className={clsx("border-t border-stone-100", !r.is_active && "opacity-50")}>
                  <td className="p-2 capitalize">{r.face_shape || <span className="text-stone-400">any</span>}</td>
                  <td>{r.skin_tone ? SKIN_TONE_LABELS[r.skin_tone as keyof typeof SKIN_TONE_LABELS] : <span className="text-stone-400">any</span>}</td>
                  <td className="capitalize">{r.item_type}{r.category ? ` / ${r.category}` : ""}</td>
                  <td className="max-w-xs"><span className="font-medium">{r.value}</span>{r.reason && <span className="block text-xs text-stone-500">{r.reason}</span>}</td>
                  <td>{r.product_name ? <span className="flex items-center gap-1"><Swatch hex={r.shade_hex || "#ccc"} size={14} /> {r.product_name}</span> : "–"}</td>
                  <td>{r.priority}</td>
                  <td className="whitespace-nowrap text-right">
                    <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => { setError(null); setEditing({ id: r.id, faceShape: r.face_shape || "", skinTone: r.skin_tone || "", itemType: r.item_type, category: r.category || "", value: r.value, reason: r.reason || "", productId: r.product_id ? String(r.product_id) : "", priority: String(r.priority) }); }}>Edit</button>
                    <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => toggle(r)}>{r.is_active ? "Disable" : "Enable"}</button>
                    <button type="button" className="btn-ghost px-2 py-1 text-xs text-red-600" onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit rule" : "Add rule"} wide>
        {editing && (
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="r-shape">Face shape</label><select id="r-shape" className="input" value={editing.faceShape} onChange={(e) => setEditing({ ...editing, faceShape: e.target.value })}><option value="">Any</option>{FACE_SHAPES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</select></div>
            <div><label className="label" htmlFor="r-tone">Skin tone</label><select id="r-tone" className="input" value={editing.skinTone} onChange={(e) => setEditing({ ...editing, skinTone: e.target.value })}><option value="">Any</option>{SKIN_TONES.map((s) => <option key={s} value={s}>{SKIN_TONE_LABELS[s]}</option>)}</select></div>
            <div><label className="label" htmlFor="r-type">Item type</label><select id="r-type" className="input" value={editing.itemType} onChange={(e) => setEditing({ ...editing, itemType: e.target.value })}>{["makeup", "accessory", "hairstyle"].map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}</select></div>
            <div><label className="label" htmlFor="r-cat">Category</label><select id="r-cat" className="input" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}><option value="">–</option>{[...CATEGORIES, "hairstyle"].map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}</select></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="r-val">Recommendation</label><input id="r-val" className="input" value={editing.value} onChange={(e) => setEditing({ ...editing, value: e.target.value })} required minLength={2} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="r-reason">Reason shown to the user</label><input id="r-reason" className="input" value={editing.reason} onChange={(e) => setEditing({ ...editing, reason: e.target.value })} /></div>
            <div><label className="label" htmlFor="r-prod">Linked product (optional)</label><select id="r-prod" className="input" value={editing.productId} onChange={(e) => setEditing({ ...editing, productId: e.target.value })}><option value="">None</option>{products.map((p) => <option key={p.id} value={p.id}>{CATEGORY_LABELS[p.category]}: {p.name} – {p.shade_name}</option>)}</select></div>
            <div><label className="label" htmlFor="r-prio">Priority (0–100)</label><input id="r-prio" type="number" min={0} max={100} className="input" value={editing.priority} onChange={(e) => setEditing({ ...editing, priority: e.target.value })} /></div>
            <div className="space-y-2 sm:col-span-2"><p className="text-xs text-stone-500">A rule needs a face shape, a skin tone, or both. Rules with both are shown first.</p><Alert>{error}</Alert><button type="submit" className="btn-primary">Save rule</button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}

function Salons() {
  const [salons, setSalons] = useState<Salon[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => { api<{ salons: Salon[] }>("/admin/salons").then((r) => setSalons(r.salons)).catch((e) => setError(errorMessage(e))); }, []);
  useEffect(() => { load(); }, [load]);
  const setStatus = async (s: Salon, status: string) => { await api(`/admin/salons/${s.id}/status`, { method: "PATCH", body: { status } }).catch((e) => setError(errorMessage(e))); load(); };
  if (!salons) return <PageLoader />;
  return (
    <div className="space-y-3">
      <Alert>{error}</Alert>
      {salons.map((s) => (
        <div key={s.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 hover:shadow-lg transition-shadow">
          <div>
            <p className="font-semibold"><Link href={`/salons/${s.id}`} className="hover:underline hover:text-rose-700 transition-colors">{s.name}</Link> <StatusBadge status={s.status} /></p>
            <p className="text-sm text-stone-500">{[s.area, s.city].filter(Boolean).join(", ")} · Owner: {s.owner_name} ({s.owner_email}) · {s.service_count} services</p>
          </div>
          <div className="flex gap-2">
            {s.status !== "approved" && <button type="button" className="btn-primary py-1.5 transition-transform hover:scale-105" onClick={() => setStatus(s, "approved")}>Approve</button>}
            {s.status !== "suspended" && <button type="button" className="btn-secondary py-1.5 text-red-600 transition-transform hover:scale-105" onClick={() => setStatus(s, "suspended")}>Suspend</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Users() {
  const [users, setUsers] = useState<(User & { is_active: boolean; created_at: string })[] | null>(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => { api<{ users: (User & { is_active: boolean; created_at: string })[] }>(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`).then((r) => setUsers(r.users)).catch((e) => setError(errorMessage(e))); }, [q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const update = async (id: number, body: Record<string, unknown>) => { await api(`/admin/users/${id}`, { method: "PATCH", body }).catch((e) => setError(errorMessage(e))); load(); };
  return (
    <div>
      <input className="input mb-3 max-w-sm" placeholder="Search by name or e-mail" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
      <Alert>{error}</Alert>
      {!users ? <PageLoader /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="bg-stone-50 text-left text-stone-500"><tr><th className="p-2">Name</th><th>E-mail</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-stone-100 hover:bg-stone-50 transition-colors">
                  <td className="p-2 font-medium">{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <select className="rounded border border-stone-200 bg-white px-1 py-0.5 text-xs" value={u.role} onChange={(e) => update(u.id, { role: e.target.value })} aria-label={`Role of ${u.name}`}>
                      <option value="user">User</option><option value="salon_owner">Salon owner</option><option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>{u.is_active ? <span className="chip bg-emerald-100 text-emerald-700">active</span> : <span className="chip bg-red-100 text-red-700">suspended</span>}</td>
                  <td>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="text-right"><button type="button" className="btn-ghost px-2 py-1 text-xs transition-transform hover:scale-105" onClick={() => update(u.id, { isActive: !u.is_active })}>{u.is_active ? "Suspend" : "Reactivate"}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const tabs: [Tab, string][] = [["overview", "Overview"], ["products", "Product catalog"], ["rules", "Recommendation rules"], ["salons", "Salons"], ["users", "Users"]];
  return (
    <div className="page">
      <h1 className="h1 mb-4">Administration</h1>
      <div className="mb-5 flex gap-1 overflow-x-auto border-b border-stone-200">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={clsx("whitespace-nowrap border-b-2 px-3 py-2 text-sm", tab === k ? "border-rose-600 font-medium text-rose-700" : "border-transparent text-stone-500 hover:text-stone-800")}>{label}</button>
        ))}
      </div>
      {tab === "overview" && <Overview />}
      {tab === "products" && <Products />}
      {tab === "rules" && <Rules />}
      {tab === "salons" && <Salons />}
      {tab === "users" && <Users />}
    </div>
  );
}

export default function AdminPage() {
  return <RequireAuth roles={["admin"]}><AdminDashboard /></RequireAuth>;
}
