"use client";
import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { api, type Wish } from "@/lib/api";
import type { Guest, Template, Wedding } from "@/types";
import { Replies, type Reply, type ReplySource } from "./interactive";
import { Invitation } from "./invitation";
export type Invitee = { id: string; name: string; household: string; maxAttendees: number; language: "km" | "en"; askNames: boolean; rsvp: Reply | null };
export function PublishedInvitation({ slug, token, wedding, template, replies, wishes: initial, invitee }: { slug: string; token?: string; wedding: Wedding; template: Template; replies: boolean; wishes: Wish[]; invitee?: Invitee }) {
  const { locale } = useI18n();
  const [wishes, setWishes] = useState(initial);
  const [rsvp, setRsvp] = useState(invitee?.rsvp ?? null);
  const guest: Guest | undefined = invitee && { id: invitee.id, token: token!, name: invitee.name, household: invitee.household, phone: "", category: "", type: invitee.household ? "household" : "individual", maxAttendees: invitee.maxAttendees, language: invitee.language, askNames: invitee.askNames };
  const source = useMemo<ReplySource>(() => ({
    rsvp, wishes,
    saveRsvp: async (r) => { setRsvp((await api<Invitee>(`/public/${slug}/guests/${token}/rsvp`, { method: "PUT", json: r })).rsvp); },
    reportGift: (g) => api(`/public/${slug}/gifts`, { json: { ...g, token: token ?? "" } }),
    postWish: async (name, text) => { setWishes((await api<{ wishes: Wish[] }>(`/public/${slug}/wishes`, { json: { name, text, token: token ?? "" } })).wishes); },
  }), [rsvp, wishes, slug, token]);
  return <Replies.Provider value={source}><main><Invitation wedding={wedding} template={template} initialLang={invitee?.language ?? locale} guest={guest} live opening replies={replies} /></main></Replies.Provider>;
}
