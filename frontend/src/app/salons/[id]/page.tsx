"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Clock, Mail, MapPin, Phone, Star, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import { api, errorMessage } from "@/lib/api";
import type { Salon, User } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import {
  Alert, PageLoader, SalonImage, Spinner, Stars, StatusBadge, formatPrice, titleCase,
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

  const load = useCallback(
    () => api<{ salon: Salon }>(`/salons/${id}`).then((r) => setSalon(r.salon)).catch((e) => setError(errorMessage(e))),
    [id],
  );

  useEffect(() => { load(); }, [load, user]);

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
            {salon.avg_rating != null && (
              <p className="mt-1 flex items-center gap-2 text-sm">
                <Stars rating={Number(salon.avg_rating)} />
                <span className="font-semibold">{Number(salon.avg_rating).toFixed(1)}</span>
                <span className="text-stone-500">· {salon.review_count} review{salon.review_count === 1 ? "" : "s"}</span>
              </p>
            )}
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
                  <li key={s.id} className="flex items-center justify-between py-2.5 hover:bg-stone-50 px-2 rounded-lg transition-colors">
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
          {(salon.staff || []).length > 0 && (
            <section className="card p-5">
              <h2 className="mb-3 text-lg font-semibold">Meet the team</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {salon.staff!.filter((s) => s.is_active).map((s) => (
                  <li key={s.id} className="flex items-start gap-3 rounded-xl border border-stone-200 p-3 hover:shadow-sm transition-shadow">
                    {s.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.photo_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-100 text-lg font-semibold text-rose-700">{s.name.charAt(0)}</span>
                    )}
                    <div className="min-w-0">
                      <p className="font-medium">{s.name}{s.title && <span className="ml-1 text-xs font-normal text-stone-500">· {s.title}</span>}</p>
                      {s.specialties?.length > 0 && <p className="text-xs text-stone-500">{s.specialties.join(", ")}</p>}
                      {s.bio && <p className="mt-0.5 text-xs text-stone-500">{s.bio}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-semibold">Portfolio</h2>
            {(salon.portfolio || []).length === 0 ? <p className="text-sm text-stone-500">No portfolio photos yet.</p> : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {salon.portfolio!.map((img) => (
                  <figure key={img.id} className="group">
                    <SalonImage url={img.url} seed={`${img.id}${img.caption}`} label={img.caption || ""} className="aspect-square w-full rounded-xl transition-transform group-hover:scale-105" />
                    {img.caption && <figcaption className="mt-1 text-xs text-stone-500">{img.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-semibold">Reviews</h2>
            <Reviews salon={salon} user={user} onChanged={load} />
          </section>
        </div>

        <aside className="card h-fit p-5 sticky top-20">
          <h2 className="mb-3 text-lg font-semibold">Request an appointment</h2>
          {!user ? (
            <div className="space-y-2 text-sm">
              <p className="text-stone-600">Log in to send an appointment request.</p>
              <Link href={`/login?next=/salons/${id}`} className="btn-primary w-full transition-transform hover:scale-105">Log in</Link>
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
              <button type="submit" className="btn-primary w-full transition-transform hover:scale-105" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Send request</button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

function Reviews({ salon, user, onChanged }: { salon: Salon; user: User | null; onChanged: () => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [hoverRating, setHoverRating] = useState(0);

  const reviews = salon.reviews || [];
  const mine = reviews.find((r) => r.is_mine);
  const isOwner = !!user && user.id === salon.owner_id;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!rating) { setError("Choose a star rating."); return; }
    setBusy(true);
    try {
      await api(`/salons/${salon.id}/reviews`, { method: "POST", body: { rating, comment: comment || undefined } });
      setNotice(mine ? "Your review was updated." : "Thanks! Your review was posted.");
      setRating(0);
      setComment("");
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setError(null);
    setBusy(true);
    try {
      await api(`/salons/${salon.id}/reviews/mine`, { method: "DELETE" });
      setNotice("Your review was removed.");
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {reviews.length === 0 ? (
        <p className="text-sm text-stone-500">No reviews yet. Be the first to share your experience.</p>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="border-b border-stone-100 pb-3 last:border-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{r.user_name}{r.is_mine && <span className="ml-1 text-xs text-stone-400">(you)</span>}</p>
                <Stars rating={r.rating} />
              </div>
              {r.comment && <p className="mt-1 text-sm text-stone-600">{r.comment}</p>}
              <p className="mt-1 text-xs text-stone-400">{new Date(r.created_at).toLocaleDateString()}</p>
            </li>
          ))}
        </ul>
      )}

      {isOwner ? null : !user ? (
        <p className="text-sm text-stone-600">
          <Link href={`/login?next=/salons/${salon.id}`} className="text-rose-700 underline">Log in</Link> to write a review.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-2 rounded-xl bg-stone-50 p-3">
          <p className="text-sm font-medium">{mine ? "Update your review" : "Write a review"}</p>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                onMouseEnter={() => setHoverRating(n)}
                onMouseLeave={() => setHoverRating(0)}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                aria-pressed={rating === n}
                className="transition-transform hover:scale-125"
              >
                <Star
                  className={clsx("h-6 w-6", n <= (hoverRating || rating) ? "text-amber-400" : "text-stone-300")}
                  fill="currentColor"
                />
              </button>
            ))}
          </div>
          <textarea className="input" rows={2} maxLength={1000} placeholder="How was your experience? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="flex items-center gap-2">
            <button type="submit" className="btn-primary transition-transform hover:scale-105" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} {mine ? "Update review" : "Post review"}</button>
            {mine && (
              <button type="button" className="btn-secondary transition-transform hover:scale-105" onClick={remove} disabled={busy}><Trash2 className="h-4 w-4" /> Delete</button>
            )}
          </div>
        </form>
      )}
      <Alert>{error}</Alert>
      {notice && <Alert kind="success">{notice}</Alert>}
    </div>
  );
}
