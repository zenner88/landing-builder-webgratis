const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ??
  "http://localhost:3000";

export async function api<T>(path: string, init?: {
  method?: string;
  body?: unknown;
  cache?: RequestCache;
}): Promise<T> {
  const isServer = typeof window === "undefined";
  const url = isServer ? `${BASE_URL}${path}` : path;

  const headers: Record<string, string> = {};
  if (init?.body && !(init.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (isServer) {
    try {
      const { cookies } = await import("next/headers");
      const cookieHeader = (await cookies()).toString();
      if (cookieHeader) headers["Cookie"] = cookieHeader;
    } catch {}
  }

  const res = await fetch(url, {
    method: init?.method ?? "GET",
    headers,
    body: init?.body instanceof FormData ? init.body : init?.body ? JSON.stringify(init.body) : undefined,
    cache: init?.cache ?? "no-store",
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? `${init?.method ?? "GET"} ${path} failed`);
  }

  return res.json();
}
