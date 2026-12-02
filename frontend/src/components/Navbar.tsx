"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Bell, Menu, Sparkles, X } from "lucide-react";
import { clsx } from "clsx";
import { useAuth } from "./AuthProvider";
import { api } from "@/lib/api";
import type { Notification } from "@/lib/types";

export default function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);

  const loadNotes = useCallback(() => {
    if (!user) return;
    api<{ notifications: Notification[]; unread: number }>("/notifications")
      .then((r) => { setNotes(r.notifications); setUnread(r.unread); })
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    loadNotes();
    if (!user) return undefined;
    const t = setInterval(loadNotes, 30000);
    return () => clearInterval(t);
  }, [user, loadNotes, pathname]);

  useEffect(() => { setOpen(false); setBellOpen(false); }, [pathname]);

  const links = [
    { href: "/try-on", label: "Try On" },
    { href: "/analysis", label: "My Analysis" },
    { href: "/catalog", label: "Catalog" },
    { href: "/salons", label: "Salons" },
    ...(user ? [{ href: "/looks", label: "My Looks" }, { href: "/settings", label: "Settings" }] : []),
    ...(user?.role === "user" ? [{ href: "/appointments", label: "Appointments" }] : []),
    ...(user?.role === "salon_owner" ? [{ href: "/owner", label: "My Salon" }, { href: "/owner/appointments", label: "Requests" }] : []),
    ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  const openBell = async () => {
    setBellOpen((v) => !v);
    if (unread) {
      await api("/notifications/read-all", { method: "PATCH" }).catch(() => undefined);
      setUnread(0);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-1.5 font-display text-lg font-semibold tracking-wide text-rose-800">
          <Sparkles className="h-5 w-5" /> Beauty AR
        </Link>
        <nav className="hidden flex-1 items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={clsx("rounded-full px-3 py-1.5 text-sm", pathname === l.href ? "bg-rose-100 text-rose-800" : "text-stone-600 hover:bg-stone-100")}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user && (
            <div className="relative">
              <button type="button" onClick={openBell} className="relative rounded-full p-2 hover:bg-stone-100" aria-label="Notifications">
                <Bell className="h-5 w-5" />
                {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] text-white">{unread}</span>}
              </button>
              {bellOpen && (
                <div className="absolute right-0 mt-2 max-h-96 w-80 overflow-y-auto rounded-xl border border-stone-200 bg-white p-2 shadow-lg">
                  {notes.length === 0 && <p className="p-3 text-sm text-stone-500">No notifications yet.</p>}
                  {notes.map((n) => (
                    <button
                      type="button"
                      key={n.id}
                      onClick={() => n.link && router.push(n.link)}
                      className={clsx("block w-full rounded-lg p-2 text-left text-sm hover:bg-stone-50", !n.is_read && "bg-rose-50")}
                    >
                      <p>{n.message}</p>
                      <p className="mt-0.5 text-xs text-stone-400">{new Date(n.created_at).toLocaleString()}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-sm text-stone-600">{user.name.split(" ")[0]}</span>
              <button type="button" className="btn-secondary py-1.5" onClick={() => { logout(); router.push("/"); }}>Log out</button>
            </div>
          ) : (
            <div className="hidden gap-2 sm:flex">
              <Link href="/login" className="btn-ghost py-1.5">Log in</Link>
              <Link href="/register" className="btn-primary py-1.5">Sign up</Link>
            </div>
          )}
          <button type="button" className="rounded-full p-2 hover:bg-stone-100 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-stone-200 bg-white px-4 py-2 lg:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="block rounded-lg px-3 py-2 text-sm hover:bg-stone-100">{l.label}</Link>
          ))}
          <div className="mt-2 border-t border-stone-100 pt-2">
            {user ? (
              <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-stone-100" onClick={() => { logout(); router.push("/"); }}>
                Log out ({user.name})
              </button>
            ) : (
              <>
                <Link href="/login" className="block rounded-lg px-3 py-2 text-sm hover:bg-stone-100">Log in</Link>
                <Link href="/register" className="block rounded-lg px-3 py-2 text-sm hover:bg-stone-100">Sign up</Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
