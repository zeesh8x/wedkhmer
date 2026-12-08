import type { Guest, Rsvp } from "@/types";
export type RsvpError = "countRequired" | "overLimit";
/** Attendance rule. The API must apply the same rule server-side (Phase 5). */
export function validateRsvp(guest: Pick<Guest, "maxAttendees">, attending: boolean, count: number): RsvpError | null {
  if (!attending) return null;
  if (!Number.isInteger(count) || count < 1) return "countRequired";
  if (count > guest.maxAttendees) return "overLimit";
  return null;
}
export function summarize(guests: Guest[], rsvps: Rsvp[]) {
  const by = new Map(rsvps.map((r) => [r.guestId, r]));
  const s = { invitations: guests.length, confirmed: 0, declined: 0, pending: 0, expected: 0, invited: 0 };
  for (const g of guests) {
    s.invited += g.maxAttendees;
    const r = by.get(g.id);
    if (!r) s.pending++;
    else if (r.attending) { s.confirmed++; s.expected += Math.min(r.count, g.maxAttendees); }
    else s.declined++;
  }
  return s;
}
