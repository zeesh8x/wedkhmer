"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { ArrowDown, ArrowUp, Crown, ImagePlus, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Invitation } from "@/features/invitation/invitation";
import { TemplateCard } from "@/features/templates/template-card";
import { dictionaries } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import { ruleBasedSuggestion } from "@/lib/designer";
import { ACCEPTED_TYPES, prepareImage, type FileError } from "@/lib/images";
import { cn, uid } from "@/lib/utils";
import { demoWedding } from "@/mocks/wedding";
import { priceOf } from "@/services/catalog";
import type { PhotoRole, Plan, Template, Wedding, WeddingEvent } from "@/types";
import type { WizardError } from "./validate";

export type StepProps = { w: Wedding; set: (p: Partial<Wedding> | ((w: Wedding) => Partial<Wedding>)) => void; errors: Record<string, WizardError> };
const grid = "grid gap-4 sm:grid-cols-2";

export function StudioInvite({ onOpen, disabled }: { onOpen: () => void; disabled?: boolean }) {
  const { t } = useI18n(); const s = t.studio;
  return <div className="mb-5 border border-gold bg-white p-4"><p className="flex items-center gap-2 font-semibold text-wine"><Crown className="size-4 text-gold" />{s.title}</p><p className="my-2 text-sm text-muted">{disabled ? s.pickFirst : s.invite}</p><Button variant="gold" size="sm" disabled={disabled} onClick={onOpen}>{s.open}</Button></div>;
}

export function CoupleStep({ w, set, errors }: StepProps) {
  const { t } = useI18n(); const s = t.wizard;
  const text = (k: "brideName" | "brideNameKm" | "groomName" | "groomNameKm" | "brideParents" | "groomParents", label: string) =>
    <Field label={label} error={errors[k] && s[errors[k] as "errName"]}><Input value={w[k] ?? ""} maxLength={k.endsWith("Parents") ? 200 : 80} aria-invalid={!!errors[k]} lang={k.endsWith("Km") ? "km" : undefined} onChange={(e) => set({ [k]: e.target.value })} /></Field>;
  return <div className="space-y-6"><div className={grid}>{text("brideName", s.brideName)}{text("brideNameKm", s.brideNameKm)}{text("groomName", s.groomName)}{text("groomNameKm", s.groomNameKm)}</div>
    <div className={grid}>{text("brideParents", s.brideParents)}{text("groomParents", s.groomParents)}
      <Field label={s.language}><Select value={w.language} onChange={(e) => set({ language: e.target.value as Wedding["language"] })}>{(["both", "km", "en"] as const).map((l) => <option key={l} value={l}>{t.langs[l]}</option>)}</Select></Field>
      <Field label={s.type}><Select value={w.type} onChange={(e) => set({ type: e.target.value as Wedding["type"] })}>{Object.entries(s.types).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field></div></div>;
}

export function EventsStep({ w, set, errors }: StepProps) {
  const { t } = useI18n(); const s = t.wizard;
  const edit = (id: string, p: Partial<WeddingEvent>) => set((c) => ({ events: c.events.map((e) => (e.id === id ? { ...e, ...p } : e)) }));
  return <div className="space-y-6">
    {w.events.map((e, i) => {
      const f = (k: keyof WeddingEvent, label: string, type = "text", cls = "") => { const err = errors[`${e.id}.${k}`]; return <Field className={cls} label={label} error={err && s[err as "errName"]}><Input type={type} value={e[k] ?? ""} maxLength={k === "mapsUrl" ? 500 : 160} aria-invalid={!!err} onChange={(x) => edit(e.id, { [k]: x.target.value })} /></Field>; };
      return <fieldset key={e.id} className="border border-line bg-white p-4 sm:p-6" data-testid="event"><legend className="h3 px-2">{s.event} {i + 1}</legend>
        <div className={grid}>{f("name", s.eventName)}{f("nameKm", s.eventNameKm)}{f("date", s.date, "date")}<div className="grid grid-cols-2 gap-3">{f("start", s.start, "time")}{f("end", `${s.end} (${t.common.optional})`, "time")}</div>{f("venue", s.venue)}{f("address", s.address)}{f("mapsUrl", `${s.maps} (${t.common.optional})`, "url", "sm:col-span-2")}
          <Field className="sm:col-span-2" label={`${s.description} (${t.common.optional})`}><Textarea rows={2} maxLength={500} value={e.description} onChange={(x) => edit(e.id, { description: x.target.value })} /></Field></div>
        {w.events.length > 1 && <Button variant="ghost" size="sm" className="mt-3 text-red-800" onClick={() => set((c) => ({ events: c.events.filter((x) => x.id !== e.id) }))}><Trash2 />{t.common.remove}</Button>}
      </fieldset>;
    })}
    <Button variant="outline" disabled={w.events.length >= 10} onClick={() => set((c) => ({ events: [...c.events, { id: uid(), name: "", date: c.events.at(-1)?.date ?? "", start: "", end: "", venue: "", address: "", mapsUrl: "", description: "" }] }))}><Plus />{s.addEvent}</Button>
  </div>;
}

function FileButton({ label, onFile, multiple }: { label: string; onFile: (f: File[]) => void; multiple?: boolean }) {
  return <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-gold px-4 font-semibold hover:bg-gold-soft/30 focus-within:outline-2 focus-within:outline-gold"><ImagePlus className="size-4" />{label}
    <input type="file" className="sr-only" multiple={multiple} accept={ACCEPTED_TYPES.join(",")} onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) onFile(f); }} /></label>;
}

export function PhotosStep({ w, set }: StepProps) {
  const { t } = useI18n(); const s = t.wizard;
  const [error, setError] = useState<{ role: string; code: FileError } | null>(null);
  const [busy, setBusy] = useState("");
  const single = (r: PhotoRole) => r === "bride" || r === "groom" || r === "couple";
  async function add(role: PhotoRole, files: File[]) {
    setError(null); setBusy(role);
    for (const file of files.slice(0, 12)) {
      const r = await prepareImage(file);
      if ("error" in r) { setError({ role, code: r.error }); continue; }
      set((c) => ({ photos: [...c.photos.filter((p) => !(single(role) && p.role === role)), { id: uid(), role, src: r.src }].slice(0, 20) }));
    }
    setBusy("");
  }
  const move = (id: string, d: -1 | 1) => set((c) => {
    const list = [...c.photos], i = list.findIndex((p) => p.id === id), role = list[i].role;
    let j = i + d; while (list[j] && list[j].role !== role) j += d;
    if (!list[j]) return {};
    [list[i], list[j]] = [list[j], list[i]]; return { photos: list };
  });
  return <div><p className="mb-6 text-muted">{s.photoHelp}</p><div className="space-y-5">{(Object.keys(s.roles) as PhotoRole[]).map((role) => {
    const list = w.photos.filter((p) => p.role === role);
    return <section key={role} className="border-t border-line pt-4"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="h3 !text-xl">{s.roles[role]}</h3><FileButton label={busy === role ? t.common.loading : s.addPhoto} multiple={!single(role)} onFile={(f) => add(role, f)} /></div>
      {error?.role === role && <p role="alert" className="mt-2 text-red-800">{s.fileErrors[error.code]}</p>}
      {list.length ? <ul className="mt-3 flex flex-wrap gap-3">{list.map((p, i) => <li key={p.id} className="w-36 border border-line bg-white p-1.5" data-testid="photo"><img src={p.src} alt={`${s.roles[role]} ${i + 1}`} className="aspect-square w-full object-cover" />
        <div className="mt-1 flex justify-between">{!single(role) && <><Button variant="ghost" size="icon" aria-label={s.moveUp} disabled={i === 0} onClick={() => move(p.id, -1)}><ArrowUp /></Button><Button variant="ghost" size="icon" aria-label={s.moveDown} disabled={i === list.length - 1} onClick={() => move(p.id, 1)}><ArrowDown /></Button></>}<Button variant="ghost" size="icon" className="ml-auto text-red-800" aria-label={t.common.remove} onClick={() => set((c) => ({ photos: c.photos.filter((x) => x.id !== p.id) }))}><Trash2 /></Button></div></li>)}</ul>
        : <p className="mt-2 text-sm text-muted">{s.noPhotos}</p>}
    </section>;
  })}</div></div>;
}

export function QrStep({ w, set, errors }: StepProps) {
  const { t } = useI18n(); const s = t.wizard;
  const [error, setError] = useState<FileError | null>(null);
  async function upload([file]: File[]) {
    const r = await prepareImage(file, { max: 1400, lossless: true });
    if ("error" in r) return setError(r.error);
    setError(null); set((c) => ({ qr: { recipient: "", ...c.qr, src: r.src, isSample: false } }));
  }
  const edit = (k: "recipient" | "bank" | "note", v: string) => set((c) => (c.qr ? { qr: { ...c.qr, [k]: v } } : {}));
  return <div><p className="mb-5 text-muted">{s.qrHelp}</p><p className="mb-6 border-l-2 border-warning pl-4">{t.home.blessingsNote}</p>
    <div className="grid gap-6 md:grid-cols-[15rem_1fr]">
      <div>{w.qr ? <div className="border border-gold bg-white p-3"><img src={w.qr.src} alt={s.qr} className="aspect-square w-full object-contain" /></div> : <div className="grid aspect-square place-items-center border border-dashed border-gold text-muted">{s.qr}</div>}
        <div className="mt-3 flex flex-wrap gap-2"><FileButton label={w.qr ? s.qrChange : s.qrAdd} onFile={upload} />{w.qr && <Button variant="ghost" onClick={() => set({ qr: null })}><Trash2 />{t.common.remove}</Button>}</div>
        {error && <p role="alert" className="mt-2 text-red-800">{s.fileErrors[error]}</p>}</div>
      {w.qr && <div className="space-y-4"><Field label={s.recipient} error={errors.recipient && s.errRequired}><Input value={w.qr.recipient} maxLength={100} onChange={(e) => edit("recipient", e.target.value)} /></Field>
        <Field label={`${s.bank} (${t.common.optional})`}><Input value={w.qr.bank ?? ""} maxLength={80} onChange={(e) => edit("bank", e.target.value)} /></Field>
        <Field label={`${s.note} (${t.common.optional})`}><Textarea rows={3} maxLength={300} value={w.qr.note ?? ""} onChange={(e) => edit("note", e.target.value)} /></Field></div>}
    </div></div>;
}

const presets = [
  demoWedding.message,
  { en: "With great happiness, we would love you to celebrate the day we begin our life together.", km: "ដោយក្ដីរីករាយ យើងខ្ញុំសូមអញ្ជើញលោកអ្នក មកចូលរួមអបអរថ្ងៃដែលយើងចាប់ផ្ដើមជីវិតរួមគ្នា។" },
  { en: "Please join us on our wedding day.", km: "សូមអញ្ជើញចូលរួមក្នុងថ្ងៃមង្គលការរបស់យើង។" },
];
export function MessageStep({ w, set }: StepProps) {
  const { t, locale } = useI18n(); const s = t.wizard;
  const [tab, setTab] = useState<"km" | "en">(w.language === "both" ? locale : w.language);
  const lang = w.language === "both" ? tab : w.language;
  return <div>
    {w.language === "both" && <div className="mb-5 flex gap-2">{(["km", "en"] as const).map((l) => <Button key={l} size="sm" variant={lang === l ? "primary" : "outline"} aria-pressed={lang === l} onClick={() => setTab(l)}>{t.langs[l]}</Button>)}</div>}
    <p className="mb-2 font-semibold">{s.presets}</p><div className="mb-6 grid gap-3 sm:grid-cols-3">{presets.map((p, i) => <button type="button" key={i} onClick={() => set({ message: { ...p } })} className={cn("border border-line bg-white p-4 text-left hover:border-gold", w.message[lang] === p[lang] && "border-wine ring-1 ring-wine")}><span className="font-semibold text-wine">{s.presetNames[i]}</span><span lang={lang} className="mt-1 line-clamp-4 block text-sm text-muted">{p[lang]}</span></button>)}</div>
    <Field label={lang === "km" ? s.msgKm : s.msgEn}><Textarea key={lang} lang={lang} rows={6} maxLength={600} value={w.message[lang]} onChange={(e) => set((c) => ({ message: { ...c.message, [lang]: e.target.value } }))} /></Field>
    <p className="mt-1 text-right text-sm text-muted">{w.message[lang].length} / 600</p>
  </div>;
}

export function TemplateStep({ w, set, errors, templates, plans, initialPlan, openStudio }: StepProps & { templates: Template[]; plans: Plan[]; initialPlan?: string; openStudio: () => void }) {
  const { t, locale } = useI18n(); const s = t.wizard;
  const [plan, setPlan] = useState(initialPlan ?? "");
  const [prompt, setPrompt] = useState("");
  const [rec, setRec] = useState("");
  const [preview, setPreview] = useState<Template | null>(null);
  const list = templates.filter((x) => !plan || x.plan === plan).sort((a, b) => Number(b.slug === rec) - Number(a.slug === rec));
  const choose = (slug: string) => set((c) => (c.templateSlug === slug ? {} : { templateSlug: slug, colors: undefined, animation: undefined, design: undefined }));
  return <div>
    <StudioInvite disabled={!w.templateSlug} onOpen={openStudio} />
    {errors.template && <p role="alert" className="mb-4 text-red-800">{s.templateNeeded}</p>}
    <div className="mb-6 grid gap-3 border border-line bg-white p-4 md:grid-cols-[1fr_auto_12rem] md:items-end">
      <Field label={s.askAi} hint={t.home.aiNote}><Input value={prompt} maxLength={500} placeholder={s.aiPlaceholder} onChange={(e) => setPrompt(e.target.value)} /></Field>
      <Button variant="gold" className="md:mb-7" disabled={!prompt.trim()} onClick={() => { setPlan(""); setRec(ruleBasedSuggestion(prompt, templates).recommended_template); }}><Sparkles />{t.dash.aiRun}</Button>
      <Field label={s.compare} className="md:mb-7"><Select value={plan} onChange={(e) => setPlan(e.target.value)}><option value="">{t.common.all}</option>{plans.map((p) => <option key={p.id} value={p.id}>{p.name[locale]} · {p.price_usd ? `$${p.price_usd}` : t.common.free}</option>)}</Select></Field>
    </div>
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3">{list.map((x) => <div key={x.slug} className={cn(x.slug === rec && "outline-2 outline-offset-4 outline-gold")}>
      <TemplateCard template={x} wedding={w} price={priceOf(plans, x.plan)} selected={w.templateSlug === x.slug} footer={<div className="mt-2 flex flex-wrap gap-2"><Button size="sm" aria-pressed={w.templateSlug === x.slug} onClick={() => choose(x.slug)}>{w.templateSlug === x.slug ? t.common.selected : t.common.select}</Button><Button size="sm" variant="outline" onClick={() => setPreview(x)}>{t.common.preview}</Button></div>} /></div>)}</div>
    <Modal open={!!preview} onOpenChange={(o) => !o && setPreview(null)} title={preview?.name[locale] ?? ""} closeLabel={t.common.close} className="w-[min(96vw,30rem)]">
      {preview && <><div className="max-h-[65dvh] overflow-y-auto border border-gold"><Invitation wedding={preview.slug === w.templateSlug ? w : { ...w, templateSlug: preview.slug, colors: undefined, animation: undefined, design: undefined }} template={preview} initialLang={locale} /></div><Button className="mt-4 w-full" onClick={() => { choose(preview.slug); setPreview(null); }}>{t.common.select} {preview.name[locale]}</Button></>}
    </Modal>
  </div>;
}

export function ReviewStep({ w, template, plan, goTo, openStudio }: { w: Wedding; template?: Template; plan?: Plan; goTo: (s: number) => void; openStudio: () => void }) {
  const { t, locale } = useI18n(); const s = t.wizard;
  if (!template || !plan) return <div className="border border-dashed border-gold p-10 text-center"><p>{s.templateNeeded}</p><Button className="mt-4" onClick={() => goTo(5)}>{s.steps[5]}</Button></div>;
  return <div className="grid gap-6 xl:grid-cols-[1fr_17rem]">
    <div className="relative max-h-[70dvh] transform-gpu overflow-y-auto border border-gold" data-testid="final-preview"><Invitation wedding={w} template={template} initialLang={locale} /></div>
    <aside className="xl:order-last"><div className="mb-4"><StudioInvite onOpen={openStudio} /></div><div className="border border-line bg-white p-5"><p className="text-sm text-muted">{template.name[locale]} · {plan.name[locale]}</p><p className="mt-1">{s.total}</p><p className="font-display text-4xl text-wine" data-testid="total">{plan.price_usd ? `$${plan.price_usd.toFixed(2)}` : dictionaries[locale].common.free}</p></div>
      <ul className="mt-4 divide-y divide-line border-y border-line">{s.steps.slice(0, 6).map((name, i) => <li key={name} className="flex items-center justify-between py-1"><span>{name}</span><Button variant="ghost" size="sm" aria-label={`${s.editStep}: ${name}`} onClick={() => goTo(i)}>{s.editStep}</Button></li>)}</ul></aside>
  </div>;
}
