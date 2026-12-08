/** Catalogue access. Reads the API when API_URL is set; otherwise the shared seed files the API is seeded from. */
import plansSeed from "@shared/plans.json";
import templatesSeed from "@shared/templates.json";
import type { Plan, Template } from "@/types";
async function fromApi<T>(path: string, fallback: T): Promise<T> {
  const base = process.env.API_URL;
  if (!base) return fallback;
  try {
    const r = await fetch(`${base}/api/v1${path}`, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    if (!r.ok) throw new Error(String(r.status));
    const body = await r.json();
    return body.items as T;
  } catch (e) { console.warn(`[catalog] API unavailable for ${path}, using seed file:`, (e as Error).message); return fallback; }
}
export const getPlans = () => fromApi<Plan[]>("/plans", plansSeed as Plan[]);
export const getTemplates = () => fromApi<Template[]>("/templates?page_size=100", templatesSeed as unknown as Template[]);
export const priceOf = (plans: Plan[], id: string) => plans.find((p) => p.id === id)?.price_usd ?? 0;
