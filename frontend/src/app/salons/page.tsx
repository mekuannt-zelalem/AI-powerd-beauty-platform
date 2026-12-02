"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MapPin, Search } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { SERVICE_TYPES, type Salon } from "@/lib/types";
import {
  Alert, EmptyState, PageHero, PageLoader, SalonImage, Stars, formatPrice, titleCase,
} from "@/components/ui";

function SalonDirectory() {
  const params = useSearchParams();
  const [salons, setSalons] = useState<Salon[] | null>(null);
  const [areas, setAreas] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [serviceType, setServiceType] = useState(params.get("serviceType") || "");
  const [area, setArea] = useState("");
  const [sort, setSort] = useState<"name" | "rating">("name");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { api<{ areas: string[] }>("/salons/areas").then((r) => setAreas(r.areas)).catch(() => undefined); }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (q) p.set("q", q);
      if (serviceType) p.set("serviceType", serviceType);
      if (area) p.set("area", area);
      p.set("sort", sort);
      api<{ salons: Salon[] }>(`/salons?${p}`).then((r) => { setSalons(r.salons); setError(null); }).catch((e) => setError(errorMessage(e)));
    }, 250);
    return () => clearTimeout(t);
  }, [q, serviceType, area, sort]);

  return (
    <>
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_160px_160px_160px]">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input className="input pl-9" placeholder="Search salons or services" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search salons" />
        </div>
        <select className="input" value={serviceType} onChange={(e) => setServiceType(e.target.value)} aria-label="Service type">
          <option value="">All services</option>
          {SERVICE_TYPES.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
        </select>
        <select className="input" value={area} onChange={(e) => setArea(e.target.value)} aria-label="Area">
          <option value="">All areas</option>
          {areas.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value as "name" | "rating")} aria-label="Sort salons">
          <option value="name">Name A–Z</option>
          <option value="rating">Top rated</option>
        </select>
      </div>
      <Alert>{error}</Alert>
      {!salons ? <PageLoader /> : salons.length === 0 ? <EmptyState title="No salons match your filters" /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {salons.map((s) => (
            <Link key={s.id} href={`/salons/${s.id}`} className="card overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1">
              <SalonImage url={s.cover_url} seed={s.name} label={s.name} className="h-36 w-full" />
              <div className="space-y-2 p-4">
                <p className="font-semibold hover:text-rose-700 transition-colors">{s.name}</p>
                {s.avg_rating != null && (
                  <p className="flex items-center gap-1.5 text-sm">
                    <Stars rating={Number(s.avg_rating)} />
                    <span className="font-medium text-stone-700">{Number(s.avg_rating).toFixed(1)}</span>
                    <span className="text-stone-400">({s.review_count} review{s.review_count === 1 ? "" : "s"})</span>
                  </p>
                )}
                <p className="flex items-center gap-1 text-sm text-stone-500"><MapPin className="h-3.5 w-3.5" /> {[s.area, s.city].filter(Boolean).join(", ")}</p>
                <div className="flex flex-wrap gap-1">
                  {s.service_types?.map((t) => <span key={t} className="chip bg-rose-50 text-rose-700">{titleCase(t)}</span>)}
                </div>
                <p className="text-sm">From <span className="font-semibold">{formatPrice(s.starting_price)}</span> · {s.service_count} services</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export default function SalonsPage() {
  return (
    <div className="page">
      <PageHero
        title="Salon Directory"
        subtitle="Find salons near you, browse their work and team, see prices, and request an appointment."
        image="/images/salon-interior-3.jpg"
        imageAlt="Salon interior"
      />
      <Suspense fallback={<PageLoader />}><SalonDirectory /></Suspense>
    </div>
  );
}
