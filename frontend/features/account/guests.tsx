"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Download, Plus, Send, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Modal } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { money } from "@/features/dashboard/shared";
import { PageHead, Stats } from "@/features/dashboard/shell";
import { useI18n } from "@/i18n/provider";
import { api, ApiError, type Gift, type GuestRow, type Saved, type Wish } from "@/lib/api";
import { downloadCsv, guestsFromCsv, telegramUrl, whatsappUrl } from "@/lib/csv";
import { num } from "@/lib/dates";

/** Picks which saved wedding a dashboard page is about. */
function useWedding(initial?: string) {
  const [items, setItems] = useState<Saved[] | null>(null); const [id, setId] = useState(initial ?? ""); const [failed, setFailed] = useState(false);
  useEffect(() => { api<{ items: Saved[] }>("/weddings?page_size=100").then((r) => { setItems(r.items); setId((c) => (r.items.some((x) => x.id === c) ? c : (r.items.find((x) => x.publicSlug) ?? r.items.find((x) => x.plan) ?? r.items[0])?.id ?? "")); }, () => setFailed(true)); }, []);
  return { items, id, setId, failed, current: items?.find((x) => x.id === id) };
}
function Picker({ w }: { w: ReturnType<typeof useWedding> }) {
  const { t } = useI18n();
  if ((w.items?.length ?? 0) < 2) return null;
  return <Field label={t.guestbook.which} className="mb-5 max-w-sm"><Select value={w.id} onChange={(e) => w.setId(e.target.value)}>{w.items!.map((x) => <option key={x.id} value={x.id}>{[x.wedding.brideName || x.wedding.brideNameKm, x.wedding.groomName || x.wedding.groomNameKm].filter(Boolean).join(" & ") || t.cloud.untitled}</option>)}</Select></Field>;
}
function Gate({ w, title, children }: { w: ReturnType<typeof useWedding>; title: string; children: (s: Saved) => React.ReactNode }) {
  const { t } = useI18n();
  return <><PageHead title={title} />{w.failed ? <p role="alert">{t.pay.failed}</p> : !w.items ? <p role="status">{t.common.loading}</p> : !w.current ? <><p className="mb-4">{t.guestbook.none}</p><Button asChild><Link href="/create">{t.nav.create}</Link></Button></> : <><Picker w={w} /><div key={w.id}>{children(w.current)}</div></>}</>;
}

const blank = { name: "", household: "", phone: "", maxAttendees: 1, language: "km" as "km" | "en", askNames: false };
function Book({ saved }: { saved: Saved }) {
  const { t, locale } = useI18n(); const d = t.dash; const g = t.guestbook;
  const [data, setData] = useState<{ items: GuestRow[]; limit: number; publicSlug: string | null } | null>(null);
  const [edit, setEdit] = useState<(typeof blank & { id?: string }) | null>(null);
  const [query, setQuery] = useState(""); const [note, setNote] = useState(""); const [error, setError] = useState("");
  const base = `/weddings/${saved.id}/guests`;
  const load = useCallback(() => api<NonNullable<typeof data>>(base).then(setData, () => setError(t.pay.failed)), [base, t]);
  useEffect(() => { void load(); }, [load]);
  const explain = (e: unknown) => (e instanceof ApiError && (e.status === 402 || e.status === 422) ? e.message : t.pay.failed);
  const run = async (fn: () => Promise<unknown>) => { setError(""); setNote(""); try { await fn(); await load(); return true; } catch (e) { setError(explain(e)); return false; } };
  if (!data) return error ? <p role="alert">{error}</p> : <p role="status">{t.common.loading}</p>;
  if (!data.limit) return <div className="border border-gold bg-white p-6"><p className="mb-4">{g.needPlan}</p><Button asChild><Link href={`/checkout?wedding=${saved.id}`}>{g.upgrade}</Link></Button></div>;
  const replied = data.items.filter((x) => x.rsvp); const yes = replied.filter((x) => x.rsvp!.attending);
  const path = (x: GuestRow) => `/i/${data.publicSlug}/${x.token}`;
  const shown = data.items.filter((x) => `${x.name} ${x.household} ${x.phone}`.toLowerCase().includes(query.toLowerCase()));
  const status = (x: GuestRow) => (!x.rsvp ? d.pendingS : x.rsvp.attending ? `${d.accepted} (${num(x.rsvp.count, locale)})` : d.declinedS);
  async function importFile(file: File) {
    const list = file.size < 500_000 ? guestsFromCsv(await file.text()) : [];
    if (!list.length) return setError(g.importEmpty);
    if (await run(() => api(`${base}/import`, { json: { guests: list.slice(0, 500) } }))) setNote(`${num(Math.min(list.length, 500), locale)} ${g.imported}`);
  }
  return <>
    <Stats items={[{ label: d.totalInvites, value: num(data.items.length, locale), note: `${num(data.items.length, locale)} / ${num(data.limit, locale)} ${g.count}` }, { label: d.confirmedH, value: num(yes.length, locale) }, { label: d.declinedH, value: num(replied.length - yes.length, locale) }, { label: d.pendingH, value: num(data.items.length - replied.length, locale) }, { label: d.expected, value: num(yes.reduce((s, x) => s + x.rsvp!.count, 0), locale) }, { label: d.seatsTotal, value: num(data.items.reduce((s, x) => s + x.maxAttendees, 0), locale) }]} />
    {!data.publicSlug && <p className="mt-5 border-l-2 border-warning bg-white p-4">{g.notLive} <Link className="underline" href={`/checkout?wedding=${saved.id}`}>{t.pay.publish}</Link></p>}
    <div className="mt-6 flex flex-wrap items-center gap-2"><Button onClick={() => setEdit({ ...blank })}><Plus />{d.addGuest}</Button>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-gold px-4 font-semibold focus-within:outline-2"><Upload className="size-4" />{g.importCsv}<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void importFile(f); }} /></label>
      <Button variant="outline" disabled={!data.items.length} onClick={() => downloadCsv("guests.csv", [[d.guestName, d.household, d.phone, d.max, d.status, d.message, d.link], ...data.items.map((x) => [x.name, x.household, x.phone, x.maxAttendees, status(x), x.rsvp?.message ?? "", data.publicSlug ? location.origin + path(x) : ""])])}><Download />{t.common.download}</Button></div>
    <p className="mt-2 text-sm text-muted">{g.importHelp}</p>
    {note && <p role="status" className="mt-3 text-success">{note}</p>}{error && !edit && <p role="alert" className="mt-3 text-red-800">{error}</p>}
    <Input className="mt-4 max-w-sm" aria-label={t.common.search} placeholder={t.common.search} value={query} onChange={(e) => setQuery(e.target.value)} />
    {shown.length ? <ul className="mt-4 divide-y divide-line border border-line bg-white">{shown.slice(0, 300).map((x) => <li key={x.id} className="space-y-2 p-4" data-testid="guest-row"><div className="flex flex-wrap justify-between gap-2"><button type="button" className="text-left font-semibold underline-offset-4 hover:underline" onClick={() => setEdit({ id: x.id, name: x.name, household: x.household, phone: x.phone, maxAttendees: x.maxAttendees, language: x.language, askNames: x.askNames })}>{x.name}</button><span className="text-sm">{status(x)}</span></div>
      <p className="text-sm text-muted">{[x.household, x.phone, `${d.max}: ${num(x.maxAttendees, locale)}`].filter(Boolean).join(" · ")}</p>{x.rsvp?.message && <p className="text-sm [overflow-wrap:anywhere]">{x.rsvp.message}</p>}{!!x.rsvp?.names.length && <p className="text-sm">{x.rsvp.names.join(", ")}</p>}
      <div className="flex flex-wrap gap-2">{data.publicSlug && <><CopyButton path={path(x)} size="sm" /><Button size="sm" variant="outline" onClick={() => window.open(telegramUrl(location.origin + path(x), d.shareText), "_blank", "noopener")}><Send />{d.share}</Button><Button size="sm" variant="outline" onClick={() => window.open(whatsappUrl(`${d.shareText} ${location.origin + path(x)}`, x.phone), "_blank", "noopener")}><Send />{d.shareWa}</Button></>}
        <Button size="sm" variant="ghost" className="text-red-800" onClick={() => { if (confirm(d.deleteConfirm)) void run(() => api(`${base}/${x.id}`, { method: "DELETE" })); }}><Trash2 />{t.common.delete}</Button></div></li>)}</ul> : <p className="mt-4 border border-dashed border-gold p-8 text-center">{d.noGuests}</p>}
    <Modal open={!!edit} onOpenChange={(o) => { if (!o) { setEdit(null); setError(""); } }} title={edit?.id ? d.editGuest : d.addGuest} closeLabel={t.common.close}>{edit && <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (!edit.name.trim()) return setError(d.nameNeeded); const { id, ...body } = edit; if (await run(() => api(id ? `${base}/${id}` : base, { method: id ? "PUT" : "POST", json: body }))) setEdit(null); }}>
      <Field label={d.guestName}><Input maxLength={100} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field><Field label={d.household}><Input maxLength={100} value={edit.household} onChange={(e) => setEdit({ ...edit, household: e.target.value })} /></Field><Field label={d.phone}><Input maxLength={30} value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
      <Field label={d.max}><Input type="number" min={1} max={50} value={edit.maxAttendees} onChange={(e) => setEdit({ ...edit, maxAttendees: Math.min(50, Math.max(1, +e.target.value || 1)) })} /></Field><Field label={d.prefLang}><Select value={edit.language} onChange={(e) => setEdit({ ...edit, language: e.target.value as "km" })}><option value="km">ខ្មែរ</option><option value="en">English</option></Select></Field>
      <label className="flex gap-2"><input type="checkbox" checked={edit.askNames} onChange={(e) => setEdit({ ...edit, askNames: e.target.checked })} />{d.askNames}</label>{error && <p role="alert" className="text-red-800">{error}</p>}<Button type="submit">{d.saveGuest}</Button></form>}</Modal>
  </>;
}

function Inbox({ saved }: { saved: Saved }) {
  const { t, locale } = useI18n(); const d = t.dash; const g = t.guestbook; const base = `/weddings/${saved.id}`;
  const [data, setData] = useState<{ wishes: Wish[]; gifts: Gift[] } | null>(null); const [error, setError] = useState("");
  const load = useCallback(() => api<NonNullable<typeof data>>(`${base}/replies`).then(setData, () => setError(t.pay.failed)), [base, t]);
  useEffect(() => { void load(); }, [load]);
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); await load(); setError(""); } catch { setError(t.pay.failed); } };
  if (!data) return error ? <p role="alert">{error}</p> : <p role="status">{t.common.loading}</p>;
  const sum = (c: "USD" | "KHR", status?: string) => money(data.gifts.filter((x) => x.currency === c && (!status || x.verification_status === status)).reduce((s, x) => s + (x.amount ?? 0), 0), c, locale);
  return <>{error && <p role="alert" className="mb-4 text-red-800">{error}</p>}
    <p className="mb-5 border-l-2 border-warning bg-white p-4">{d.giftNote}</p>
    <Stats items={[{ label: d.totalReported, value: <span className="text-2xl">{sum("USD")} + {sum("KHR")}</span> }, { label: d.verified, value: <span className="text-2xl">{sum("USD", "verified")} + {sum("KHR", "verified")}</span> }]} />
    <h2 className="h3 mb-3 mt-8">{g.gifts}</h2>{data.gifts.length ? <ul className="divide-y divide-line border border-line bg-white">{data.gifts.map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-3 p-4" data-testid="gift"><div className="min-w-0"><p className="font-semibold">{x.name} · {money(x.amount, x.currency, locale)}</p><p className="text-sm text-muted [overflow-wrap:anywhere]">{x.message}</p><p className="text-sm">{x.verification_status === "verified" ? d.verified : d.unverified}</p></div><Button size="sm" variant="outline" onClick={() => run(() => api(`${base}/gifts/${x.id}`, { method: "PATCH", json: { verification_status: x.verification_status === "verified" ? "unverified" : "verified" } }))}>{x.verification_status === "verified" ? g.unmark : g.markChecked}</Button></li>)}</ul> : <p className="border border-dashed border-gold p-8 text-center">{d.noBlessings}</p>}
    <h2 className="h3 mb-3 mt-8">{g.wishes}</h2>{data.wishes.length ? <ul className="divide-y divide-line border border-line bg-white">{data.wishes.map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-3 p-4"><div className="min-w-0"><p className={x.hidden ? "text-muted line-through" : ""}>{x.text}</p><p className="text-sm text-muted">{x.name}</p></div><Button size="sm" variant="outline" onClick={() => run(() => api(`${base}/wishes/${x.id}`, { method: "PATCH", json: { hidden: !x.hidden } }))}>{x.hidden ? g.show : g.hide}</Button></li>)}</ul> : <p className="border border-dashed border-gold p-8 text-center">{g.noWishes}</p>}
  </>;
}
export function GuestBook({ initial }: { initial?: string }) { const { t } = useI18n(); const w = useWedding(initial); return <Gate w={w} title={t.dash.nav.guests}>{(s) => <Book saved={s} />}</Gate>; }
export function ReplyInbox() { const { t } = useI18n(); const w = useWedding(); return <Gate w={w} title={t.dash.nav.blessings}>{(s) => <Inbox saved={s} />}</Gate>; }
