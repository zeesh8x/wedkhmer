"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Download, Send, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Modal } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { useI18n } from "@/i18n/provider";
import { telegramUrl, whatsappUrl } from "@/lib/csv";
import { num } from "@/lib/dates";
import { summarize } from "@/lib/rsvp";
import { cn, guestToken, uid } from "@/lib/utils";
import { useDemoStore } from "@/mocks/demo-store";
import type { Guest } from "@/types";
import { exportGuests, guestPath, statusOf } from "./shared";
import { PageHead, Stats } from "./shell";

const blank = (): Guest => ({ id: "", token: "", name: "", household: "", phone: "", email: "", type: "individual", maxAttendees: 1, language: "km", category: "", askNames: false });

function GuestForm({ initial, onDone }: { initial: Guest; onDone: () => void }) {
  const { t } = useI18n(); const d = t.dash; const store = useDemoStore();
  const [g, setG] = useState(initial); const [error, setError] = useState("");
  const set = (p: Partial<Guest>) => setG((c) => ({ ...c, ...p }));
  return <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
    e.preventDefault();
    if (!g.name.trim()) return setError(d.nameNeeded);
    if (!Number.isInteger(g.maxAttendees) || g.maxAttendees < 1 || g.maxAttendees > 50) return setError(d.maxNeeded);
    const saved = { ...g, name: g.name.trim(), maxAttendees: g.type === "individual" ? Math.min(g.maxAttendees, 2) : g.maxAttendees, id: g.id || uid(), token: g.token || guestToken() };
    store.update((s) => ({ guests: g.id ? s.guests.map((x) => (x.id === g.id ? saved : x)) : [saved, ...s.guests],
      rsvps: s.rsvps.map((r) => (r.guestId === saved.id ? { ...r, count: Math.min(r.count, saved.maxAttendees) } : r)) }));
    onDone();
  }}>
    <Field label={d.guestName} className="sm:col-span-2"><Input value={g.name} maxLength={100} onChange={(e) => set({ name: e.target.value })} /></Field>
    <Field label={d.invType}><Select value={g.type} onChange={(e) => set({ type: e.target.value as Guest["type"], maxAttendees: e.target.value === "individual" ? 1 : Math.max(g.maxAttendees, 2) })}><option value="individual">{d.individual}</option><option value="household">{d.householdType}</option></Select></Field>
    <Field label={d.max}><Input type="number" min={1} max={g.type === "individual" ? 2 : 50} value={Number.isNaN(g.maxAttendees) ? "" : g.maxAttendees} onChange={(e) => set({ maxAttendees: e.target.valueAsNumber })} /></Field>
    <Field label={d.household}><Input value={g.household} maxLength={100} onChange={(e) => set({ household: e.target.value })} /></Field>
    <Field label={d.phone}><Input type="tel" value={g.phone} maxLength={30} onChange={(e) => set({ phone: e.target.value })} /></Field>
    <Field label={`${d.email} (${t.common.optional})`}><Input type="email" value={g.email ?? ""} maxLength={150} onChange={(e) => set({ email: e.target.value })} /></Field>
    <Field label={d.category}><Input value={g.category} maxLength={60} onChange={(e) => set({ category: e.target.value })} /></Field>
    <Field label={d.prefLang}><Select value={g.language} onChange={(e) => set({ language: e.target.value as Guest["language"] })}><option value="km">{t.langs.km}</option><option value="en">{t.langs.en}</option></Select></Field>
    <label className="flex items-center gap-2 self-end py-3"><input type="checkbox" className="size-5 accent-wine" checked={!!g.askNames} onChange={(e) => set({ askNames: e.target.checked })} />{d.askNames}</label>
    {error && <p role="alert" className="text-red-800 sm:col-span-2">{error}</p>}
    <div className="flex justify-end gap-2 sm:col-span-2"><Button variant="ghost" onClick={onDone}>{t.common.cancel}</Button><Button type="submit">{d.saveGuest}</Button></div>
  </form>;
}

const Badge = ({ s }: { s: "pending" | "accepted" | "declined" }) => { const { t } = useI18n(); return <span className={cn("inline-block border px-2 text-sm", s === "accepted" ? "border-success text-success" : s === "declined" ? "border-muted text-muted" : "border-warning text-[#8a5d12]")}>{s === "accepted" ? t.dash.accepted : s === "declined" ? t.dash.declinedS : t.dash.pendingS}</span>; };

function Share({ g }: { g: Guest }) {
  const { t } = useI18n(); const [origin, setOrigin] = useState(""); useEffect(() => setOrigin(location.origin), []);
  const url = origin + guestPath(g);
  return <div className="flex flex-wrap gap-2"><CopyButton path={guestPath(g)} size="sm" />
    <Button asChild size="sm" variant="ghost"><a href={telegramUrl(url, t.dash.shareText)} target="_blank" rel="noopener noreferrer"><Send />Telegram</a></Button>
    <Button asChild size="sm" variant="ghost"><a href={whatsappUrl(`${t.dash.shareText} ${url}`, g.phone)} target="_blank" rel="noopener noreferrer"><Send />WhatsApp</a></Button></div>;
}

export function Guests() {
  const { t, locale } = useI18n(); const d = t.dash; const store = useDemoStore(); const params = useSearchParams();
  const [q, setQ] = useState(""); const [status, setStatus] = useState(""); const [sort, setSort] = useState("name");
  const [editing, setEditing] = useState<Guest | null>(null); const [saved, setSaved] = useState(false);
  useEffect(() => { if (params.get("add")) setEditing(blank()); }, [params]);
  const s = summarize(store.guests, store.rsvps); const n = (v: number) => num(v, locale);
  const needle = q.trim().toLowerCase();
  const list = store.guests.filter((g) => (!needle || [g.name, g.household, g.phone, g.category].join(" ").toLowerCase().includes(needle)) && (!status || statusOf(g, store.rsvps) === status))
    .sort((a, b) => (sort === "seats" ? b.maxAttendees - a.maxAttendees : a.name.localeCompare(b.name, locale)));
  return <>
    <PageHead title={d.nav.guests}><div className="flex gap-2"><Button variant="outline" onClick={() => exportGuests(store.guests, store.rsvps, t)}><Download />{t.common.download}</Button><Button onClick={() => { setSaved(false); setEditing(blank()); }}><UserPlus />{d.addGuest}</Button></div></PageHead>
    <Stats items={[{ label: d.totalInvites, value: n(s.invitations) }, { label: d.confirmedH, value: n(s.confirmed) }, { label: d.declinedH, value: n(s.declined) }, { label: d.pendingH, value: n(s.pending) }, { label: d.expected, value: n(s.expected) }, { label: d.seatsTotal, value: n(s.invited) }]} />
    <p className="mt-3 text-sm text-muted">{d.importSoon}</p>
    <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_12rem_12rem]"><Field label={t.common.search}><Input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
      <Field label={d.status}><Select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">{t.common.all}</option><option value="accepted">{d.accepted}</option><option value="declined">{d.declinedS}</option><option value="pending">{d.pendingS}</option></Select></Field>
      <Field label={d.sort}><Select value={sort} onChange={(e) => setSort(e.target.value)}><option value="name">{d.sortName}</option><option value="seats">{d.sortSeats}</option></Select></Field></div>
    <p role="status" className="mt-3 min-h-6 text-success">{saved ? d.saved : ""}</p>
    {list.length ? <ul className="divide-y divide-line border border-line bg-white">{list.map((g) => <li key={g.id} className="grid gap-3 p-4 xl:grid-cols-[1fr_auto_auto] xl:items-center" data-testid="guest-row">
      <div className="min-w-0"><Link href={`/dashboard/guests/${g.id}`} className="font-semibold text-wine underline decoration-gold underline-offset-4">{g.name}</Link><p className="text-sm text-muted">{[g.household, g.category, `${d.max}: ${n(g.maxAttendees)}`].filter(Boolean).join(", ")}</p></div>
      <div><Badge s={statusOf(g, store.rsvps)} /></div>
      <div className="flex flex-wrap items-center gap-2"><Share g={g} /><Button size="sm" variant="ghost" onClick={() => { setSaved(false); setEditing(g); }}>{t.common.edit}</Button></div></li>)}</ul>
      : <p className="border border-dashed border-gold p-10 text-center">{d.noGuests}</p>}
    <Modal open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title={editing?.id ? d.editGuest : d.addGuest} closeLabel={t.common.close}>{editing && <GuestForm key={editing.id} initial={editing} onDone={() => { setEditing(null); setSaved(true); }} />}</Modal>
  </>;
}

export function GuestDetail({ id }: { id: string }) {
  const { t, locale } = useI18n(); const d = t.dash; const store = useDemoStore(); const router = useRouter();
  const [editing, setEditing] = useState(false);
  const g = store.guests.find((x) => x.id === id);
  if (!store.ready) return <p role="status">{t.common.loading}</p>;
  if (!g) return <><p className="mb-4">{d.noGuests}</p><Button asChild variant="outline"><Link href="/dashboard/guests">{d.back}</Link></Button></>;
  const r = store.rsvps.find((x) => x.guestId === id);
  return <><Button asChild variant="link" className="mb-4"><Link href="/dashboard/guests">{d.back}</Link></Button>
    <PageHead title={g.name}><Badge s={statusOf(g, store.rsvps)} /></PageHead>
    <dl className="grid gap-px border border-line bg-line sm:grid-cols-2">{[[d.household, g.household], [d.invType, g.type === "household" ? d.householdType : d.individual], [d.max, num(g.maxAttendees, locale)], [d.phone, g.phone], [d.email, g.email], [d.category, g.category], [d.prefLang, t.langs[g.language]], [d.expected, r?.attending ? num(r.count, locale) : "—"]].map(([k, v]) => <div key={k} className="bg-white p-4"><dt className="text-sm text-muted">{k}</dt><dd>{v || "—"}</dd></div>)}</dl>
    <h2 className="h3 mt-8">{d.message}</h2><p className="text-muted">{r ? [r.message, r.names.join(", ")].filter(Boolean).join(" — ") || "—" : d.noReply}</p>
    <h2 className="h3 mt-8">{d.link}</h2><p className="my-2 break-all text-sm"><Link className="underline" href={guestPath(g)}>{guestPath(g)}</Link></p><Share g={g} />
    <div className="mt-10 flex gap-2 border-t border-line pt-5"><Button onClick={() => setEditing(true)}>{d.editGuest}</Button><Button variant="ghost" className="text-red-800" onClick={() => { if (!confirm(d.deleteConfirm)) return; router.push("/dashboard/guests"); store.update((s) => ({ guests: s.guests.filter((x) => x.id !== id), rsvps: s.rsvps.filter((x) => x.guestId !== id) })); }}><Trash2 />{t.common.delete}</Button></div>
    <Modal open={editing} onOpenChange={setEditing} title={d.editGuest} closeLabel={t.common.close}><GuestForm initial={g} onDone={() => setEditing(false)} /></Modal>
  </>;
}
