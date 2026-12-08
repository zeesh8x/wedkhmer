import type { Wedding } from "@/types";
export type User = { id: string; name: string; email: string; role: string };
export type Saved = { id: string; version: number; updatedAt: string; wedding: Wedding; plan: string | null; publicSlug: string | null; publishedAt: string | null; unpublishedChanges: boolean };
export type Order = { id: string; code: string; plan: string; amountUsd: number; status: "pending" | "submitted" | "paid" | "rejected" | "cancelled"; payerName: string; bankReference: string; note: string; weddingId: string | null; createdAt: string; qrExpiresAt: string | null; bankReachable?: boolean; email?: string; hasProof?: boolean };
export type CheckoutInfo = { required: string; paid: string | null; covered: boolean; options: { plan: string; amountUsd: number }[]; order: Order | null };
export type PaymentInfo = { configured: boolean; automatic?: boolean; accountId?: string; qrName?: string; hasToken?: boolean; readable?: boolean; recipient?: string; bank?: string; note?: string; version?: string };
export type GuestRow = { id: string; token: string; name: string; household: string; phone: string; email: string; maxAttendees: number; language: "km" | "en"; category: string; askNames: boolean; rsvp: { attending: boolean; count: number; names: string[]; message: string; at: string } | null };
export type Wish = { id: string; name: string; text: string; hidden?: boolean; at: string };
export type Gift = { id: string; name: string; amount: number | null; currency: "USD" | "KHR"; message: string; verification_status: "unverified" | "verified"; at: string };
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
/** status 0 means the network failed before any answer arrived. */
export async function api<T = void>(path: string, init: { method?: string; json?: unknown; form?: FormData } = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/v1${path}`, { method: init.method ?? (init.json || init.form ? "POST" : "GET"), credentials: "same-origin", headers: { "x-wk-csrf": "1", ...(init.json ? { "content-type": "application/json" } : {}) }, body: init.form ?? (init.json ? JSON.stringify(init.json) : undefined) });
  } catch { throw new ApiError(0, "network"); }
  const body = r.status === 204 ? undefined : await r.json().catch(() => undefined);
  if (!r.ok) throw new ApiError(r.status, body?.error?.message ?? r.statusText);
  return body as T;
}
