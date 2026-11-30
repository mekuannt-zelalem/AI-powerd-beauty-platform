// Empty = same origin: requests go to /api and Next.js proxies them to the backend (see next.config.mjs).
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
const TOKEN_KEY = "beautyar_token";

export class ApiError extends Error {
  status: number;
  details?: { field: string; message: string }[];

  constructor(status: number, message: string, details?: { field: string; message: string }[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => window.localStorage.setItem(TOKEN_KEY, t),
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
};

type Options = Omit<RequestInit, "body"> & { body?: unknown };

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = { ...(opts.headers as Record<string, string>) };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) {
    body = opts.body;
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, { ...opts, headers, body });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data.details?.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`).join("; ");
    throw new ApiError(res.status, detail ? `${data.error} – ${detail}` : data.error || res.statusText, data.details);
  }
  return data as T;
}

export async function uploadImage(file: Blob, folder: "products" | "salons" | "snapshots"): Promise<string> {
  const fd = new FormData();
  fd.append("folder", folder);
  fd.append("image", file, "image.jpg");
  const { url } = await api<{ url: string }>("/uploads", { method: "POST", body: fd });
  return url;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
