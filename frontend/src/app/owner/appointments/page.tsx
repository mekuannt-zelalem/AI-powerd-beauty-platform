"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Appointment, AppointmentStatus } from "@/lib/types";
import {
  Alert, EmptyState, Modal, PageLoader, RequireAuth, StatusBadge, formatPrice,
} from "@/components/ui";

const FILTERS: (AppointmentStatus | "")[] = ["pending", "rescheduled", "confirmed", "declined", "cancelled", ""];

function OwnerAppointments() {
  const [items, setItems] = useState<Appointment[] | null>(null);
  const [filter, setFilter] = useState<AppointmentStatus | "">("pending");
  const [error, setError] = useState<string | null>(null);
  const [resched, setResched] = useState<Appointment | null>(null);
  const [proposal, setProposal] = useState({ date: "", time: "", note: "" });

  const load = useCallback(() => {
    api<{ appointments: Appointment[] }>(`/appointments/salon${filter ? `?status=${filter}` : ""}`)
      .then((r) => setItems(r.appointments))
      .catch((e) => setError(errorMessage(e)));
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const respond = async (a: Appointment, body: Record<string, string>) => {
    setError(null);
    try {
      await api(`/appointments/${a.id}/respond`, { method: "PATCH", body });
      setResched(null);
      load();
    } catch (e) { setError(errorMessage(e)); }
  };

  return (
    <div className="page max-w-4xl">
      <h1 className="h1 mb-1">Appointment Requests</h1>
      <p className="mb-5 text-sm text-stone-600">Accept, decline or propose a new time. Customers are notified automatically.</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f || "all"} type="button" className={filter === f ? "btn-primary capitalize" : "btn-secondary capitalize"} onClick={() => setFilter(f)}>{f || "All"}</button>
        ))}
      </div>
      <Alert>{error}</Alert>
      {!items ? <PageLoader /> : items.length === 0 ? <EmptyState title="No requests in this list" /> : (
        <div className="space-y-3">
          {items.map((a) => (
            <div key={a.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{a.user_name} <span className="text-sm font-normal text-stone-500">· {a.user_email}</span></p>
                  <p className="text-sm text-stone-600">{a.service_name} ({formatPrice(a.service_price)}, {a.duration_min} min) at {a.salon_name}</p>
                  <p className="text-sm">Requested: <strong>{a.date} at {a.time}</strong></p>
                  {a.status === "rescheduled" && <p className="text-sm text-sky-700">You proposed: {a.proposed_date} at {a.proposed_time} – waiting for the customer</p>}
                  {a.note && <p className="mt-1 text-xs text-stone-500">Customer note: {a.note}</p>}
                </div>
                <StatusBadge status={a.status} />
              </div>
              {["pending", "rescheduled"].includes(a.status) ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="btn-primary py-1.5" onClick={() => respond(a, { action: "accept" })}>Accept</button>
                  <button type="button" className="btn-secondary py-1.5" onClick={() => { setProposal({ date: a.date, time: a.time, note: "" }); setResched(a); }}>Propose new time</button>
                  <button type="button" className="btn-secondary py-1.5 text-red-600" onClick={() => respond(a, { action: "decline" })}>Decline</button>
                </div>
              ) : a.status === "cancelled" ? <p className="mt-2 text-xs text-stone-500">Cancelled by the customer – no action needed.</p> : null}
            </div>
          ))}
        </div>
      )}
      <Modal open={!!resched} onClose={() => setResched(null)} title="Propose a new time">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (resched) respond(resched, { action: "reschedule", proposedDate: proposal.date, proposedTime: proposal.time, ...(proposal.note ? { ownerNote: proposal.note } : {}) });
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label" htmlFor="p-date">Date</label><input id="p-date" type="date" className="input" value={proposal.date} onChange={(e) => setProposal({ ...proposal, date: e.target.value })} required /></div>
            <div><label className="label" htmlFor="p-time">Time</label><input id="p-time" type="time" className="input" value={proposal.time} onChange={(e) => setProposal({ ...proposal, time: e.target.value })} required /></div>
          </div>
          <div><label className="label" htmlFor="p-note">Message (optional)</label><input id="p-note" className="input" value={proposal.note} onChange={(e) => setProposal({ ...proposal, note: e.target.value })} /></div>
          <Alert>{error}</Alert>
          <button type="submit" className="btn-primary w-full">Send proposal</button>
        </form>
      </Modal>
    </div>
  );
}

export default function OwnerAppointmentsPage() {
  return <RequireAuth roles={["salon_owner"]}><OwnerAppointments /></RequireAuth>;
}
