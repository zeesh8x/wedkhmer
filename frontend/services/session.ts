import { cookies } from "next/headers";
import type { User } from "@/lib/api";
/** "demo" = no backend configured, so the sample dashboard stays open. */
export async function getSession(): Promise<{ mode: "demo" | "out" | "down" } | { mode: "in"; user: User }> {
  const base = process.env.API_URL;
  const jar = await cookies();
  if (!base) return { mode: "demo" };
  const token = jar.get("wk_session")?.value;
  if (!token || !/^[\w-]+$/.test(token)) return { mode: "out" };
  try {
    const r = await fetch(`${base}/api/v1/auth/me`, { headers: { cookie: `wk_session=${token}` }, cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (r.ok) return { mode: "in", user: await r.json() };
    return { mode: r.status === 401 ? "out" : "down" };
  } catch { return { mode: "down" }; }
}
