"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import type { Appointment } from "@/lib/types";
import {
  Alert, EmptyState, PageHero, PageLoader, RequireAuth, StatusBadge, formatPrice,
} from "@/components/ui";

function MyAppointments() {
  const [items, setItems] = useState<Appointment[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<{ appointments: Appointment[] }>("/appointments/mine").then((r) => setItems(r.appointments)).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (a: Appointment, action: "cancel" | "accept-proposal") => {
    if (action === "cancel" && !window.confirm("Cancel this appointment request?")) return;
    try {
      await api(`/appointments/${a.id}/${action}`, { method: "PATCH" });
      load();
    } catch (e) { setError(errorMessage(e)); }
  };

  return (
    <div className="page max-w-3xl">
      <PageHero
        title="My Appointments"
        subtitle="Track the status of your salon requests — confirmations, reschedules and cancellations."
        image="/images/salon.jpg"
        imageAlt="Salon workspace"
      />
      <Alert>{error}</Alert>
      {!items ? <PageLoader /> : items.length === 0 ? (
        <EmptyState title="No appointment requests yet"><Link href="/salons" className="btn-primary mt-3">Browse salons</Link></EmptyState>
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <div key={a.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link href={`/salons/${a.salon_id}`} className="font-semibold hover:underline">{a.salon_name}</Link>
                  <p className="text-sm text-stone-600">{a.service_name} · {formatPrice(a.service_price)} · {a.duration_min} min</p>
                  <p className="text-sm">{a.date} at {a.time}</p>
                  {a.note && <p className="mt-1 text-xs text-stone-500">Your note: {a.note}</p>}
                  {a.owner_note && <p className="mt-1 text-xs text-stone-500">Salon: {a.owner_note}</p>}
                </div>
                <StatusBadge status={a.status} />
              </div>
              {a.status === "rescheduled" && a.proposed_date && (
                <div className="mt-3 rounded-lg bg-sky-50 p-3 text-sm">
                  The salon proposed <strong>{a.proposed_date} at {a.proposed_time}</strong>.
                  <div className="mt-2 flex gap-2">
                    <button type="button" className="btn-primary py-1.5" onClick={() => act(a, "accept-proposal")}>Accept new time</button>
                    <button type="button" className="btn-secondary py-1.5" onClick={() => act(a, "cancel")}>Decline & cancel</button>
                  </div>
                </div>
              )}
              {["pending", "confirmed"].includes(a.status) && (
                <button type="button" className="btn-ghost mt-2 px-0 text-sm text-red-600" onClick={() => act(a, "cancel")}>Cancel request</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AppointmentsPage() {
  return <RequireAuth roles={["user"]}><MyAppointments /></RequireAuth>;
}
