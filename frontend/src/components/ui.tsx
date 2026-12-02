"use client";

import React, { useEffect } from "react";
import { clsx } from "clsx";
import { Loader2, Star, X } from "lucide-react";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import type { AppointmentStatus, Role } from "@/lib/types";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx("animate-spin", className || "h-5 w-5")} aria-label="Loading" />;
}

export function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-rose-600">
      <div className="flex flex-col items-center gap-3">
        <Spinner className="h-8 w-8" />
        <p className="text-sm text-stone-500">Loading…</p>
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-lg bg-stone-200", className)} />;
}

export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-4">
          <Skeleton className="mb-3 h-40 w-full" />
          <Skeleton className="mb-2 h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="card overflow-x-auto p-4">
      <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

export function PageHero({ title, subtitle, image, imageAlt = "", children }: {
  title: string;
  subtitle?: string;
  image?: string;
  imageAlt?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="fade-up relative mb-6 overflow-hidden rounded-3xl bg-mesh p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="h1">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-stone-600 sm:text-base">{subtitle}</p>}
          {children && <div className="mt-4">{children}</div>}
        </div>
        {image && (
          <div className="relative hidden shrink-0 sm:block">
            <div className="animate-float-slow h-36 w-52 overflow-hidden rounded-3xl shadow-xl shadow-rose-900/10 ring-4 ring-white/70 sm:h-44 sm:w-64">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt={imageAlt} className="h-full w-full object-cover" />
            </div>
            <div className="absolute -bottom-4 -left-5 h-20 w-20 rounded-2xl bg-white/70 shadow-lg backdrop-blur-sm" aria-hidden />
            <div className="absolute -right-3 -top-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/90 text-white shadow-lg" aria-hidden>
              <Star className="h-5 w-5" fill="currentColor" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info" | "warning"; children: React.ReactNode }) {
  if (!children) return null;
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-sky-200 bg-sky-50 text-sky-800",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
  }[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={clsx("fade-in rounded-lg border px-3 py-2 text-sm", styles)}>
      {children}
    </div>
  );
}

class ErrorBoundaryClass extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="page max-w-md">
          <div className="card p-6 text-center">
            <h2 className="mb-2 text-xl font-semibold text-red-700">Something went wrong</h2>
            <p className="mb-4 text-sm text-stone-600">{this.state.error?.message || "An unexpected error occurred"}</p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export function ErrorBoundary({ children }: { children: React.ReactNode }) {
  return <ErrorBoundaryClass>{children}</ErrorBoundaryClass>;
}

export function Modal({ open, onClose, title, children, wide }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={clsx("max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl", wide ? "sm:max-w-2xl" : "sm:max-w-md")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" className="rounded-full p-1 hover:bg-stone-100" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-emerald-100 text-emerald-800",
  approved: "bg-emerald-100 text-emerald-800",
  declined: "bg-red-100 text-red-700",
  suspended: "bg-red-100 text-red-700",
  rescheduled: "bg-sky-100 text-sky-800",
  cancelled: "bg-stone-200 text-stone-600",
};

export function StatusBadge({ status }: { status: AppointmentStatus | string }) {
  return <span className={clsx("chip capitalize", STATUS_STYLES[status] || "bg-stone-100 text-stone-700")}>{status}</span>;
}

export function Swatch({ hex, size = 28, selected, label, onClick }: {
  hex: string; size?: number; selected?: boolean; label?: string; onClick?: () => void;
}) {
  const cls = clsx("shrink-0 rounded-full border-2 transition", selected ? "border-rose-600 ring-2 ring-rose-300" : "border-white shadow ring-1 ring-stone-200", onClick && !selected && "hover:scale-105");
  if (!onClick) {
    return <span role="img" title={label} aria-label={label || "color swatch"} className={clsx(cls, "inline-block")} style={{ background: hex, width: size, height: size }} />;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={selected}
      className={cls}
      style={{ background: hex, width: size, height: size }}
    />
  );
}

/** Five-star rating with fractional fill (e.g. 4.5). */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center", className)} role="img" aria-label={`Rated ${rating} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="relative inline-block">
          <Star className="h-3.5 w-3.5 text-stone-300" fill="currentColor" strokeWidth={0} />
          <span className="absolute inset-0 overflow-hidden" style={{ width: `${Math.min(Math.max(rating - i, 0), 1) * 100}%` }}>
            <Star className="h-3.5 w-3.5 text-amber-400" fill="currentColor" strokeWidth={0} />
          </span>
        </span>
      ))}
    </span>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 p-10 text-center">
      <p className="font-medium text-stone-800">{title}</p>
      {children && <div className="text-sm text-stone-500">{children}</div>}
    </div>
  );
}

/** Guards a page by authentication and (optionally) role. */
export function RequireAuth({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) {
    const next = typeof window !== "undefined" ? encodeURIComponent(window.location.pathname + window.location.search) : "";
    return (
      <div className="page max-w-md">
        <EmptyState title="Please log in to continue">
          <Link href={`/login?next=${next}`} className="btn-primary mt-3">Log in</Link>
        </EmptyState>
      </div>
    );
  }
  if (roles && !roles.includes(user.role)) {
    return <div className="page max-w-md"><EmptyState title="You do not have access to this page" /></div>;
  }
  return <>{children}</>;
}

/** Deterministic gradient placeholder for salons/portfolio without uploaded photos. */
export function Placeholder({ seed, label, className }: { seed: string; label?: string; className?: string }) {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) % 360;
  return (
    <div
      className={clsx("flex items-center justify-center text-center text-sm font-medium text-white/90", className)}
      style={{ background: `linear-gradient(135deg, hsl(${h} 65% 62%), hsl(${(h + 40) % 360} 60% 45%))` }}
    >
      {label}
    </div>
  );
}

export function SalonImage({ url, seed, label, className }: { url: string | null; seed: string; label?: string; className?: string }) {
  if (url && !url.startsWith("placeholder:")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={label || seed} className={clsx("object-cover", className)} />;
  }
  return <Placeholder seed={seed} label={label} className={className} />;
}

export const formatPrice = (p: number | null | undefined) => (p == null ? "–" : `${Number(p).toLocaleString()} ETB`);
export const titleCase = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
