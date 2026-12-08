/** Same-origin gateway to the FastAPI backend: cookies stay first-party and the API needs no CORS. */
import type { NextRequest } from "next/server";
const LIMIT = 9 * 1024 * 1024;
const fail = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status });
async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const base = process.env.API_URL;
  const { path } = await params;
  if (!base) return path.join("/") === "auth/session" ? Response.json({ user: null }) : fail(503, "unavailable", "The backend is not configured");
  if (path.some((p) => p === "." || p === "..")) return fail(404, "not_found", "Not found");
  const headers = new Headers();
  for (const h of ["cookie", "content-type", "x-wk-csrf", "range", "accept", ...(process.env.TRUST_PROXY === "true" ? ["x-forwarded-for"] : [])]) { const v = req.headers.get(h); if (v) headers.set(h, v); }
  let body: ArrayBuffer | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    if (Number(req.headers.get("content-length") ?? 0) > LIMIT) return fail(413, "too_large", "The request is too large");
    body = await req.arrayBuffer();
    if (body.byteLength > LIMIT) return fail(413, "too_large", "The request is too large");
  }
  let res: Response;
  try {
    res = await fetch(`${base}/api/v1/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`, { method: req.method, headers, body: body?.byteLength ? body : undefined, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(30_000) });
  } catch { return fail(503, "unavailable", "The backend cannot be reached"); }
  const out = new Headers();
  for (const h of ["content-type", "cache-control", "accept-ranges", "content-range", "x-content-type-options"]) { const v = res.headers.get(h); if (v) out.set(h, v); }
  for (const c of res.headers.getSetCookie()) out.append("set-cookie", c);
  return new Response(res.status === 204 || res.status === 304 ? null : await res.arrayBuffer(), { status: res.status, headers: out });
}
export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
