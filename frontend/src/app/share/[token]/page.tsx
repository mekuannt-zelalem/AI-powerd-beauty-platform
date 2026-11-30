"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { CATEGORY_LABELS, type Look } from "@/lib/types";
import { Alert, PageLoader, Swatch } from "@/components/ui";

export default function SharedLookPage() {
  const { token } = useParams<{ token: string }>();
  const [look, setLook] = useState<Look | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ look: Look }>(`/looks/shared/${token}`).then((r) => setLook(r.look)).catch((e) => setError(errorMessage(e)));
  }, [token]);

  if (error) return <div className="page max-w-md"><Alert>{error}</Alert></div>;
  if (!look) return <PageLoader />;
  return (
    <div className="page max-w-lg">
      <div className="card overflow-hidden">
        {look.snapshot_url ? <img src={look.snapshot_url} alt={look.name} className="w-full" /> : (
          <div className="flex h-36 items-center justify-center gap-3 bg-gradient-to-br from-rose-100 to-amber-50">
            {look.items.map((i) => <Swatch key={i.productId} hex={i.shadeHex} size={44} />)}
          </div>
        )}
        <div className="space-y-3 p-5">
          <div>
            <p className="text-sm text-stone-500">{look.ownerName} shared a look</p>
            <h1 className="text-xl font-semibold">{look.name}</h1>
          </div>
          <ul className="space-y-1 text-sm">
            {look.items.map((i) => (
              <li key={i.productId} className="flex items-center gap-2">
                <Swatch hex={i.shadeHex} size={14} /> <span className="text-stone-500">{CATEGORY_LABELS[i.category]}:</span> {i.name} – {i.shadeName}
              </li>
            ))}
          </ul>
          <Link href={`/try-on?shared=${token}`} className="btn-primary w-full">Try this look on</Link>
          {look.ownerId && (
            <Link href={`/u/${look.ownerId}`} className="block text-center text-sm text-rose-700 underline">
              More looks by {look.ownerName}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
