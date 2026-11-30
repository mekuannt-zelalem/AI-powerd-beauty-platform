"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import type { Salon } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import {
  Alert, PageLoader, SalonImage, Spinner, StatusBadge, formatPrice, titleCase,
} from "@/components/ui";

const todayStr = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export default function SalonProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ serviceId: "", date: "", time: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    api<{ salon: Salon }>(`/salons/${id}`).then((r) => setSalon(r.salon)).catch((e) => setError(errorMessage(e)));
  }, [id, user]);

  const services = useMemo(() => (salon?.services || []).filter((s) => s.is_active), [salon]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccess(null);
    if (!form.serviceId || !form.date || !form.time) { setFormError("Choose a service, date and time."); return; }
    if (new Date(`${form.date}T${form.time}`) <= new Date()) { setFormError("Date and time must be in the future."); return; }
    setBusy(true);
    try {
      await api("/appointments", {
        method: "POST",
        body: { salonId: Number(id), serviceId: Number(form.serviceId), date: form.date, time: form.time, note: form.note || undefined },
      });
      setSuccess("Your request was sent. The salon will confirm, decline or propose a new time.");
      setForm({ serviceId: "", date: "", time: "", note: "" });
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="page max-w-lg"><Alert>{error}</Alert></div>;
  if (!salon) return <PageLoader />;

  return (
    <div className="page">
      <div className="card overflow-hidden">
        <SalonImage url={salon.cover_url} seed={salon.name} label="" className="h-48 w-full sm:h-64" />
        <div className="flex flex-wrap items-start justify-between gap-4 p-5">
          <div>
            <h1 className="h1">{salon.name}</h1>
            {salon.status !== "approved" && <div className="mt-1"><StatusBadge status={salon.status} /></div>}
            <p className="mt-2 max-w-2xl text-stone-600">{salon.description}</p>
          </div>
          <div className="space-y-1 text-sm text-stone-600">
            {(salon.address || salon.area) && <p className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {[salon.address, salon.area, salon.city].filter(Boolean).join(", ")}</p>}
            {salon.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> <a href={`tel:${salon.phone}`} className="hover:underline">{salon.phone}</a></p>}
            {salon.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {salon.email}</p>}
            {salon.opening_hours && <p className="flex items-center gap-2"><Clock className="h-4 w-4" /> {salon.opening_hours}</p>}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-semibold">Services & prices</h2>
            {services.length === 0 ? <p className="text-sm text-stone-500">No services listed yet.</p> : (
              <ul className="divide-y divide-stone-100">
                {services.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-xs text-stone-500">{titleCase(s.type)} · {s.duration_min} min{s.description ? ` · ${s.description}` : ""}</p>
                    </div>
                    <p className="font-semibold">{formatPrice(s.price)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-semibold">Portfolio</h2>
            {(salon.portfolio || []).length === 0 ? <p className="text-sm text-stone-500">No portfolio photos yet.</p> : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {salon.portfolio!.map((img) => (
                  <figure key={img.id}>
                    <SalonImage url={img.url} seed={`${img.id}${img.caption}`} label={img.caption || ""} className="aspect-square w-full rounded-xl" />
                    {img.caption && <figcaption className="mt-1 text-xs text-stone-500">{img.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="card h-fit p-5">
          <h2 className="mb-3 text-lg font-semibold">Request an appointment</h2>
          {!user ? (
            <div className="space-y-2 text-sm">
              <p className="text-stone-600">Log in to send an appointment request.</p>
              <Link href={`/login?next=/salons/${id}`} className="btn-primary w-full">Log in</Link>
            </div>
          ) : user.role !== "user" ? (
            <p className="text-sm text-stone-500">Appointment requests are sent from customer accounts.</p>
          ) : salon.status !== "approved" ? (
            <p className="text-sm text-stone-500">This salon is not accepting appointments right now.</p>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div>
                <label htmlFor="svc" className="label">Service</label>
                <select id="svc" className="input" value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value })} required>
                  <option value="">Select a service</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name} – {formatPrice(s.price)}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="date" className="label">Date</label>
                  <input id="date" type="date" className="input" min={todayStr()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
                </div>
                <div>
                  <label htmlFor="time" className="label">Time</label>
                  <input id="time" type="time" className="input" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} required />
                </div>
              </div>
              <div>
                <label htmlFor="note" className="label">Note (optional)</label>
                <textarea id="note" className="input" rows={3} maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. a look I saved, hair length…" />
              </div>
              <Alert>{formError}</Alert>
              <Alert kind="success">{success}</Alert>
              {success && <Link href="/appointments" className="block text-center text-sm text-rose-700 underline">View my appointments</Link>}
              <button type="submit" className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Send request</button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
