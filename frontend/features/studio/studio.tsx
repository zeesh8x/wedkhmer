"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Crown, Play, Square } from "lucide-react";
import { Brand } from "@/components/site/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { Button } from "@/components/ui/button";
import { CloudNote } from "@/features/account/cloud";
import { Field, Select } from "@/components/ui/field";
import { Cover } from "@/features/invitation/cover";
import { Invitation } from "@/features/invitation/invitation";
import { useMusic } from "@/features/invitation/music";
import { withDesign } from "@/features/invitation/model";
import { useI18n } from "@/i18n/provider";
import { emptyWedding, loadDraft, saveDraft } from "@/lib/draft";
import { checkAudio, khmerFonts, khmerNames, latinFonts, latinNames, makeReadable, mix, musicTracks, palettes, readable, requiredPlan, type AudioError } from "@/lib/studio";
import { cn } from "@/lib/utils";
import { demoWedding } from "@/mocks/wedding";
import type { Animation, Colors, Design, KhmerFont, LatinFont, Music, Plan, Template, Wedding } from "@/types";

const layouts = ["gate", "arch", "column", "split", "fullbleed", "medallion", "bloom", "portraits", "type", "marquee"] as const;
const choice = (on: boolean) => cn("min-h-11 border bg-white px-3 py-2 text-left hover:border-gold", on ? "border-wine ring-1 ring-wine" : "border-line");
const Panel = ({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) => <details open={open} className="border-b border-line"><summary className="h3 cursor-pointer py-4 !text-xl">{title}</summary><div className="space-y-4 pb-5">{children}</div></details>;

export function Studio({ templates, plans }: { templates: Template[]; plans: Plan[] }) {
  const { t, locale } = useI18n(); const s = t.studio; const router = useRouter();
  const [w, setW] = useState<Wedding | null | undefined>(undefined);
  const [step, setStep] = useState(6);
  const [view, setView] = useState<"card" | "full">("card");
  const [play, setPlay] = useState(0);
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const [rights, setRights] = useState(false);
  const [audioError, setAudioError] = useState<AudioError | null>(null);
  const [listen, setListen] = useState<Music | undefined>();
  const player = useMusic(listen);
  const queue = useRef(Promise.resolve());

  useEffect(() => { loadDraft().then((d) => { setW(d?.wedding ?? null); if (d) setStep(d.step); }, () => setW(null)); }, []);
  useEffect(() => { if (listen) player.play(); }, [listen]); // eslint-disable-line react-hooks/exhaustive-deps
  const persist = useCallback((wedding: Wedding) => {
    setStatus("saving");
    queue.current = queue.current.then(() => saveDraft({ wedding, step, savedAt: new Date().toISOString() })).then(() => setStatus("saved"), () => setStatus("error"));
  }, [step]);

  const header = <header className="border-b border-line bg-white"><div className="wrap flex h-18 items-center justify-between gap-3"><Brand /><LanguageSwitch /></div></header>;
  if (w === undefined) return <p role="status" className="p-12 text-center">{t.common.loading}</p>;
  const base = templates.find((x) => x.slug === w?.templateSlug);
  if (!w || !base) return <>{header}<main className="wrap py-20 text-center"><h1 className="h2">{s.title}</h1><p className="my-5">{s.noDraft}</p><div className="flex flex-wrap justify-center gap-3"><Button asChild><Link href="/create?step=6">{t.nav.create}</Link></Button>
    <Button variant="outline" onClick={() => { const next = { ...structuredClone(demoWedding), templateSlug: "royal-khmer", animation: undefined, music: undefined }; setW(next); persist({ ...emptyWedding(), ...next }); }}>{s.trySample}</Button></div></main></>;

  const wedding = w;
  const update = (p: Partial<Wedding>) => { const next = { ...wedding, ...p }; setW(next); persist(next); };
  const design = (p: Partial<Design>) => update({ design: { ...wedding.design, ...p } });
  const template = withDesign(base, wedding);
  const colors: Colors = { ...base.config.colors, ...wedding.colors };
  const paint = (c: Colors) => update({ colors: c, design: { ...wedding.design } });
  const anim = wedding.animation ?? base.config.animation;
  const plan = plans.find((p) => p.id === requiredPlan(base, wedding));
  const premium = plans.find((p) => p.id === "premium");
  const lang = wedding.language === "both" ? locale : wedding.language;
  const select = <K extends "layout" | "events" | "ornament">(key: K, label: string, options: [string, string][]) => <Field label={label}><Select value={wedding.design?.[key] ?? ""} onChange={(e) => design({ [key]: (e.target.value || undefined) as Design[K] })}><option value="">{s.fromTemplate}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>;

  async function upload(file: File) {
    const bad = checkAudio(file, new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (bad) return setAudioError(bad);
    const r = new FileReader();
    r.onload = () => { setAudioError(null); setListen(undefined); update({ music: { kind: "upload", name: file.name.slice(0, 80), src: String(r.result).replace(/^data:[^;]*/, file.type === "audio/mpeg" || file.type === "audio/mp3" ? "data:audio/mpeg" : "data:audio/mp4") } }); };
    r.onerror = () => setAudioError("content");
    r.readAsDataURL(file);
  }
  const track = (m: Music | undefined, name: string, id: string) => {
    const on = id === "none" ? !wedding.music : id === "upload" ? wedding.music?.kind === "upload" : wedding.music?.kind === "preset" && wedding.music.id === id;
    const hearing = player.playing && !!m && JSON.stringify(m) === JSON.stringify(listen);
    return <div key={id} className="flex gap-2"><button type="button" aria-pressed={on} className={cn(choice(on), "min-w-0 flex-1 truncate")} onClick={() => update({ music: m })}>{name}</button>
      {m && <Button variant="outline" size="icon" aria-label={`${hearing ? s.stop : s.listen}: ${name}`} onClick={() => { if (hearing) player.toggle(); else if (JSON.stringify(m) === JSON.stringify(listen)) player.play(); else setListen(m); }}>{hearing ? <Square /> : <Play />}</Button>}</div>;
  };

  return <div className="min-h-dvh">{header}
    <div className="wrap py-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="h2 flex items-center gap-3"><Crown className="size-7 text-gold" />{s.title}</h1><p className="text-sm text-muted" aria-live="polite" data-testid="studio-status">{status === "saved" ? t.wizard.saved : status === "saving" ? t.wizard.saving : t.wizard.saveError}</p></div>
      <CloudNote />
      <p className="mt-3 border-l-2 border-gold bg-white p-3 text-sm">{s.gate.replace("{plan}", premium?.name[locale] ?? "")}</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <section className="min-w-0 lg:sticky lg:top-4 lg:self-start">
          <div className="mb-3 flex flex-wrap justify-center gap-2">{(["card", "full"] as const).map((v) => <Button key={v} size="sm" variant={view === v && !play ? "primary" : "outline"} aria-pressed={view === v && !play} onClick={() => { setPlay(0); setView(v); }}>{s[v]}</Button>)}
            <Button size="sm" variant="gold" onClick={() => { if (player.playing) player.toggle(); setView("full"); setPlay((p) => p + 1); }}><Play />{s.play}</Button></div>
          {view === "card" && !play ? <div className="mx-auto max-w-[min(24rem,52vh)] border border-gold bg-white p-2 shadow-xl" data-testid="studio-card"><Cover wedding={wedding} template={base} lang={lang} /></div>
            : <div className="relative mx-auto h-[70dvh] max-w-[390px] transform-gpu overflow-hidden rounded-[2rem] border-[8px] border-wine-dark shadow-2xl" data-testid="studio-phone"><div key={play} className="h-full overflow-y-auto [&_[inert]]:!h-full"><Invitation wedding={wedding} template={base} initialLang={locale} opening={play > 0} /></div></div>}
        </section>
        <div>
          <Panel title={s.colours} open><p className="text-sm font-semibold">{s.palettes}</p>
            <div className="grid grid-cols-5 gap-2">{palettes.map((p) => <button type="button" key={p.id} aria-label={p.id.replace("-", " ")} aria-pressed={wedding.colors?.bg === p.colors.bg && wedding.colors?.primary === p.colors.primary} onClick={() => paint(p.colors)} className="aspect-square border-2 border-line p-1 aria-pressed:border-wine" style={{ background: p.colors.bg }}><span className="flex h-full items-end justify-center gap-1"><span className="size-3 rounded-full" style={{ background: p.colors.primary }} /><span className="size-3 rounded-full" style={{ background: p.colors.accent }} /></span></button>)}</div>
            <div className="grid grid-cols-2 gap-3">{(["bg", "ink", "primary", "accent"] as const).map((k) => <label key={k} className="flex items-center gap-2 text-sm"><input type="color" className="size-11 cursor-pointer border border-line bg-white p-1" value={/^#[0-9a-f]{6}$/i.test(colors[k]) ? colors[k] : "#000000"} onChange={(e) => paint({ ...colors, [k]: e.target.value, ...(k === "bg" && { surface: mix(e.target.value, "#ffffff", 0.08) }) })} />{s[k]}</label>)}</div>
            {!readable(colors) && <div role="alert" className="border-l-2 border-warning bg-white p-3 text-sm"><p>{s.lowContrast}</p><Button size="sm" variant="outline" className="mt-2" onClick={() => paint(makeReadable(colors))}>{s.fix}</Button></div>}
          </Panel>
          <Panel title={s.fonts}>
            <p className="text-sm font-semibold">{s.khmer}</p><div className="grid grid-cols-2 gap-2">{(Object.keys(khmerFonts) as KhmerFont[]).map((f) => <button type="button" key={f} aria-pressed={wedding.design?.fontKhmer === f} className={cn(choice(wedding.design?.fontKhmer === f), "leading-[2]")} style={{ fontFamily: khmerFonts[f] }} onClick={() => design({ fontKhmer: f })}>{khmerNames[f]}</button>)}</div>
            <p className="text-sm font-semibold">{s.latin}</p><div className="grid grid-cols-2 gap-2">{(Object.keys(latinFonts) as LatinFont[]).map((f) => <button type="button" key={f} aria-pressed={wedding.design?.fontLatin === f} className={cn(choice(wedding.design?.fontLatin === f), "text-xl")} style={{ fontFamily: latinFonts[f] }} onClick={() => design({ fontLatin: f })}>{latinNames[f]}</button>)}</div>
          </Panel>
          <Panel title={s.style}>{select("layout", s.layout, layouts.map((v) => [v, t.dash.layouts[v]]))}{select("ornament", s.ornament, Object.entries(s.ornaments))}{select("events", s.events, Object.entries(s.eventStyles))}</Panel>
          <Panel title={s.opening}><div className="grid grid-cols-2 gap-2">{(["envelope", "gates", "petals", "seal", "fade"] as Animation[]).map((a) => <button type="button" key={a} aria-pressed={anim === a} className={choice(anim === a)} onClick={() => { update({ animation: a, design: { ...wedding.design } }); setView("full"); setPlay((p) => p + 1); }}>{t.dash.anims[a]}</button>)}</div></Panel>
          <Panel title={s.music}>
            {track(undefined, s.noMusic, "none")}{musicTracks.map((m) => track({ kind: "preset", id: m.id }, m.name[locale], m.id))}
            {wedding.music?.kind === "upload" && track(wedding.music, `${s.yours}: ${wedding.music.name}`, "upload")}
            <p className="text-sm text-muted">{s.musicNote}</p>
            <div className="border-t border-line pt-4"><p className="font-semibold">{s.upload}</p><p className="text-sm text-muted">{s.uploadHelp}</p>
              <label className="my-2 flex gap-2 text-sm"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-wine" checked={rights} onChange={(e) => setRights(e.target.checked)} />{s.rights}</label>
              <input type="file" aria-label={s.upload} accept="audio/mpeg,audio/mp4,.mp3,.m4a" disabled={!rights} className="w-full text-sm disabled:opacity-40" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
              {audioError && <p role="alert" className="mt-2 text-red-800">{s.musicErrors[audioError]}</p>}</div>
          </Panel>
          <p className="mt-5 flex justify-between gap-3"><span className="text-muted">{s.needs}</span><span className="font-semibold text-wine" data-testid="studio-plan">{plan?.name[locale]} {plan?.price_usd ? `$${plan.price_usd.toFixed(2)}` : t.common.free}</span></p>
          <div className="mt-4 flex flex-wrap gap-2"><Button size="lg" className="flex-1" onClick={async () => { await queue.current; router.push("/create?step=7"); }}>{s.back}</Button><Button variant="ghost" onClick={() => update({ design: undefined, colors: undefined, animation: undefined, music: undefined })}>{s.reset}</Button></div>
        </div>
      </div>
    </div>
  </div>;
}
