"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Sparkles } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { Alert, EmptyState, PageLoader, Swatch } from "@/components/ui";

interface PublicLook {
  id: number;
  name: string;
  snapshot_url: string | null;
  share_token: string | null;
  created_at: string;
  item_count: number;
}

interface Profile {
  id: number;
  name: string;
  memberSince: string;
}

export default function PublicProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [looks, setLooks] = useState<PublicLook[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ profile: Profile; looks: PublicLook[] }>(`/users/${id}/profile`)
      .then((r) => { setProfile(r.profile); setLooks(r.looks); })
      .catch((e) => setError(errorMessage(e)));
  }, [id]);

  if (error) return <div className="page max-w-md"><Alert>{error}</Alert></div>;
  if (!profile) return <PageLoader />;

  const firstName = profile.name.split(" ")[0];

  return (
    <div className="page">
      <div className="card mb-5 flex flex-wrap items-center gap-4 p-5">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-amber-400 text-2xl font-bold text-white">
          {firstName.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1">
          <h1 className="h1">{profile.name}</h1>
          <p className="text-sm text-stone-500">
            Beauty AR member since {new Date(profile.memberSince).toLocaleDateString()} · {looks.length} shared look{looks.length === 1 ? "" : "s"}
          </p>
        </div>
        <Link href="/try-on" className="btn-primary"><Sparkles className="h-4 w-4" /> Try a look yourself</Link>
      </div>

      {looks.length === 0 ? (
        <EmptyState title={`${firstName} has not shared any looks yet`} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {looks.map((look) => (
            <Link key={look.id} href={`/share/${look.share_token}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
              {look.snapshot_url ? (
                <img src={look.snapshot_url} alt={look.name} className="h-44 w-full object-cover transition group-hover:scale-105" />
              ) : (
                <div className="flex h-28 items-center justify-center bg-gradient-to-br from-rose-50 to-amber-50">
                  <Swatch hex="#e11d48" size={40} />
                </div>
              )}
              <div className="p-4">
                <p className="font-semibold">{look.name}</p>
                <p className="text-xs text-stone-500">
                  {look.item_count} product{look.item_count === 1 ? "" : "s"} · {new Date(look.created_at).toLocaleDateString()}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
