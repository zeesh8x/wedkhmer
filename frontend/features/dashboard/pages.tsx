"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Download, MapPin, Sparkles } from "lucide-react";
import { LanguageSwitch } from "@/components/site/language-switch";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import { Cover } from "@/features/invitation/cover";
import { names, pick, suggestionColors } from "@/features/invitation/model";
import { useDraft } from "@/features/wizard/use-draft";
import { useI18n } from "@/i18n/provider";
import { downloadCsv } from "@/lib/csv";
import { formatDate, formatTime, num } from "@/lib/dates";
import { ruleBasedSuggestion, type Suggestion } from "@/lib/designer";
import { clearDraft, emptyWedding, loadDraft, saveDraft } from "@/lib/draft";
import { summarize } from "@/lib/rsvp";
import { isMapsUrl } from "@/lib/utils";
import { useDemoStore } from "@/mocks/demo-store";
import { demoViews, demoWedding } from "@/mocks/wedding";
import type { Template } from "@/types";
import { money, totals } from "./shared";
import { PageHead, Stats } from "./shell";

export function Blessings() {
  const { t, locale } = useI18n(); const d = t.dash; const { blessings } = useDemoStore();
  const unverified = blessings.filter((b) => b.verification_status === "unverified"), verified = blessings.filter((b) => b.verification_status === "verified");
  return <><PageHead title={d.nav.blessings}><Button variant="outline" disabled={!blessings.length} onClick={() => downloadCsv("blessings.csv", [[d.guest, d.amount, "currency", d.message, d.when, "verification_status"], ...blessings.map((b) => [b.name, b.amount, b.currency, b.message, b.at, b.verification_status])])}><Download />{t.common.download}</Button></PageHead>
    <p className="mb-6 border-l-2 border-warning bg-white p-4">{d.giftNote}</p>
    <Stats items={[{ label: d.totalReported, value: <span className="text-2xl">{totals(blessings, locale)}</span> }, { label: d.verified, value: num(verified.length, locale) }, { label: d.unverifiedT, value: num(unverified.length, locale) }]} />
    {blessings.length ? <ul className="mt-6 divide-y divide-line border border-line bg-white">{blessings.map((b) => <li key={b.id} className="grid gap-2 p-4 md:grid-cols-[1fr_9rem_10rem]"><div className="min-w-0"><p className="font-semibold">{b.name}</p><p className="text-sm text-muted [overflow-wrap:anywhere]">{b.message}</p><p className="text-sm text-muted">{formatDate(b.at.slice(0, 10), locale)}</p></div><p className="font-display text-2xl text-wine">{money(b.amount, b.currency, locale)}</p><p><span className="inline-block border border-warning px-2 text-sm text-[#8a5d12]">{b.verification_status === "verified" ? d.verified : d.unverified}</span></p></li>)}</ul> : <p className="mt-6 border border-dashed border-gold p-10 text-center">{d.noBlessings}</p>}
  </>;
}

export function Designer({ templates }: { templates: Template[] }) {
  const { t, locale } = useI18n(); const d = t.dash;
  const [prompt, setPrompt] = useState(""); const [res, setRes] = useState<Suggestion | null>(null); const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const x = templates.find((y) => y.slug === res?.recommended_template);
  const colors = x && res ? suggestionColors(x, res.primary_color, res.secondary_color) : undefined;
  async function apply() {
    if (!res) return;
    try {
      const old = await loadDraft(); const w = old?.wedding ?? emptyWedding();
      await saveDraft({ step: old?.step ?? 0, savedAt: new Date().toISOString(), wedding: { ...w, templateSlug: res.recommended_template, colors, design: undefined, animation: res.animation, message: { ...res.suggested_message } } });
      setNote({ ok: true, text: d.aiApplied });
    } catch { setNote({ ok: false, text: t.wizard.saveError }); }
  }
  return <><PageHead title={d.aiTitle} />
    <p className="mb-6 border-l-2 border-warning bg-white p-4" data-testid="ai-notice">{d.aiNoKey}</p>
    <form onSubmit={(e) => { e.preventDefault(); setNote(null); if (!prompt.trim()) return setNote({ ok: false, text: d.aiEmpty }); setRes(ruleBasedSuggestion(prompt, templates)); }}>
      <Field label={d.aiPrompt}><Textarea rows={3} maxLength={1000} value={prompt} placeholder={d.aiExample} onChange={(e) => setPrompt(e.target.value)} /></Field>
      <div className="mt-3 flex flex-wrap gap-2"><Button type="submit"><Sparkles />{d.aiRun}</Button><Button variant="link" onClick={() => setPrompt(d.aiExample)}>{t.wizard.presets}</Button></div></form>
    {note && <p role="status" className={note.ok ? "mt-4 text-success" : "mt-4 text-red-800"}>{note.text} {note.ok && <Link className="underline" href="/create?step=7">{d.openDraft}</Link>}</p>}
    {x && res && <section className="mt-8 grid gap-8 border-t border-gold pt-8 md:grid-cols-[18rem_1fr]" data-testid="suggestion">
      <div className="mx-auto w-full max-w-72 border border-gold bg-white p-2"><Cover wedding={{ ...demoWedding, colors }} template={x} lang={locale} /></div>
      <dl className="space-y-4"><div><dt className="text-sm text-muted">{d.aiTemplate}</dt><dd className="h3">{x.name[locale]}</dd></div>
        <div><dt className="text-sm text-muted">{d.aiColours}</dt><dd className="mt-1 flex gap-3">{[res.primary_color, res.secondary_color].map((c) => <span key={c} className="flex items-center gap-2"><span className="size-8 border border-line" style={{ background: c }} />{c}</span>)}</dd></div>
        <div><dt className="text-sm text-muted">{d.aiAnim}</dt><dd>{d.anims[res.animation]}</dd></div><div><dt className="text-sm text-muted">{d.aiPhoto}</dt><dd>{d.layouts[x.config.layout]}</dd></div>
        <div><dt className="text-sm text-muted">{d.aiMessage}</dt><dd lang="km" className="font-khmer mt-1">{res.suggested_message.km}</dd><dd lang="en" className="mt-2">{res.suggested_message.en}</dd></div>
        <Button onClick={apply}>{d.aiApply}</Button></dl></section>}
  </>;
}

export function MyWedding({ templates, view }: { templates: Template[]; view: "wedding" | "events" }) {
  const { t, locale } = useI18n(); const d = t.dash; const draft = useDraft();
  if (draft === undefined) return <p role="status">{t.common.loading}</p>;
  const w = draft?.wedding ?? demoWedding; const x = templates.find((y) => y.slug === w.templateSlug) ?? templates[0]; const n = names(w, locale);
  return <><PageHead title={view === "events" ? d.nav.events : d.weddingTitle}><Button asChild><Link href={view === "events" ? "/create?step=2" : "/create"}>{t.common.edit}</Link></Button></PageHead>
    <p className="mb-6 text-muted">{draft ? d.draftShown : d.demoShown}</p>
    {view === "events" ? <ul className="divide-y divide-line border border-line bg-white">{w.events.map((e) => <li key={e.id} className="p-5"><h2 className="h3">{pick(locale, e.name, e.nameKm) || "—"}</h2><p>{[formatDate(e.date, locale), formatTime(e.start, locale)].filter(Boolean).join(", ")}</p><p className="text-muted">{[e.venue, e.address].filter(Boolean).join(", ")}</p>{isMapsUrl(e.mapsUrl) && <a className="mt-2 inline-flex items-center gap-1 underline" href={e.mapsUrl} target="_blank" rel="noopener noreferrer"><MapPin className="size-4" />{t.inv.map}</a>}</li>)}</ul>
      : <div className="grid gap-8 md:grid-cols-[18rem_1fr]"><div className="mx-auto w-full max-w-72 border border-gold bg-white p-2"><Cover wedding={w} template={x} lang={locale} /></div>
        <dl className="divide-y divide-line border-y border-line self-start">{[[t.wizard.steps[0], `${n.bride} ${locale === "km" ? t.inv.and : "&"} ${n.groom}`], [t.wizard.type, t.wizard.types[w.type]], [t.wizard.language, t.langs[w.language]], [t.checkout.design, x.name[locale]], [d.nav.events, num(w.events.length, locale)], [t.wizard.steps[2], num(w.photos.length, locale)], ["KHQR", w.qr?.recipient || "—"]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl></div>}
  </>;
}

export function Analytics() {
  const { t, locale } = useI18n(); const d = t.dash; const store = useDemoStore(); const s = summarize(store.guests, store.rsvps); const max = Math.max(...demoViews);
  return <><PageHead title={d.analyticsTitle} />
    <figure className="border border-line bg-white p-5"><figcaption className="mb-4 font-semibold">{d.viewsChart}</figcaption><div className="flex h-44 items-end gap-1.5">{demoViews.map((v, i) => <div key={i} title={String(v)} className="flex flex-1 flex-col justify-end text-center text-xs text-muted" style={{ height: "100%" }}><span>{num(v, locale)}</span><div className="mt-1 bg-wine" style={{ height: `${(v / max) * 85}%` }} /></div>)}</div></figure>
    <section className="mt-8"><h2 className="h3 mb-3">{d.responses}</h2>{([[d.confirmedH, s.confirmed, "bg-success"], [d.declinedH, s.declined, "bg-muted"], [d.pendingH, s.pending, "bg-warning"]] as const).map(([l, v, c]) => <div key={l} className="mb-2 grid grid-cols-[8rem_1fr_3rem] items-center gap-3"><span>{l}</span><span className="h-3 bg-cream"><span className={`block h-full ${c}`} style={{ width: `${s.invitations ? (v / s.invitations) * 100 : 0}%` }} /></span><span className="text-right">{num(v, locale)}</span></div>)}</section></>;
}

export function SettingsPage() {
  const { t } = useI18n(); const d = t.dash; const store = useDemoStore(); const [done, setDone] = useState("");
  useEffect(() => { if (done) { const i = setTimeout(() => setDone(""), 3000); return () => clearTimeout(i); } }, [done]);
  const row = (title: string, body: string, control: React.ReactNode) => <section className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-5"><div><h2 className="font-semibold">{title}</h2><p className="text-sm text-muted">{body}</p></div>{control}</section>;
  return <><PageHead title={d.settings}><p role="status" className="text-success">{done}</p></PageHead>
    {row(t.nav.language, d.langBody, <LanguageSwitch />)}
    {row(d.reset, d.resetBody, <Button variant="outline" onClick={() => { store.reset(); setDone(d.done); }}>{d.reset}</Button>)}
    {row(d.resetDraft, t.wizard.resetConfirm, <Button variant="outline" onClick={async () => { if (!confirm(t.wizard.resetConfirm)) return; await clearDraft(); setDone(d.done); }}>{d.resetDraft}</Button>)}</>;
}
