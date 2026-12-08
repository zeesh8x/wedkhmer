import { downloadCsv } from "@/lib/csv";
import { num } from "@/lib/dates";
import type { Dict } from "@/i18n";
import type { Blessing, Guest, Locale, Rsvp } from "@/types";
export const guestPath = (g: Guest) => `/i/sokha-dara/${g.token}`;
export const statusOf = (g: Guest, rsvps: Rsvp[]) => { const r = rsvps.find((x) => x.guestId === g.id); return !r ? "pending" : r.attending ? "accepted" : "declined"; };
export const money = (v: number | null, c: "USD" | "KHR", l: Locale) => (v === null ? "—" : c === "USD" ? `$${num(Number(v.toFixed(2)), l)}` : `${num(v, l).replace(/\B(?=([0-9០-៩]{3})+(?![0-9០-៩]))/g, ",")}\u00a0៛`);
/** Totals are kept per currency; no invented exchange rate. */
export const totals = (b: Blessing[], l: Locale) => (["USD", "KHR"] as const).map((c) => money(b.filter((x) => x.currency === c).reduce((s, x) => s + (x.amount ?? 0), 0), c, l)).join(" + ");
export function exportGuests(guests: Guest[], rsvps: Rsvp[], t: Dict) {
  const d = t.dash;
  downloadCsv("guests.csv", [[d.guestName, d.household, d.phone, d.max, d.status, d.expected, d.message], ...guests.map((g) => { const r = rsvps.find((x) => x.guestId === g.id); const s = statusOf(g, rsvps); return [g.name, g.household, g.phone, g.maxAttendees, s === "accepted" ? d.accepted : s === "declined" ? d.declinedS : d.pendingS, r?.count ?? "", r?.message ?? ""]; })]);
}
