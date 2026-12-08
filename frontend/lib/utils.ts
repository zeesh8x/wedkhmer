import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));
export const uid = () => Math.random().toString(36).slice(2, 10);
/** Unguessable token for private invitation links (96 bits of randomness). */
export function guestToken() {
  const b = new Uint8Array(12);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
/** URL slug that keeps Khmer letters and marks. */
export function slugify(...parts: string[]) {
  return parts.join(" ").trim().toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "our-wedding";
}
export function isMapsUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && (/(^|\.)google\.(com|[a-z]{2}|(com|co)\.[a-z]{2})$/.test(u.hostname) && (u.hostname.startsWith("maps.") || u.pathname.startsWith("/maps")) || u.hostname === "maps.app.goo.gl" || (u.hostname === "goo.gl" && u.pathname.startsWith("/maps")));
  } catch { return false; }
}
