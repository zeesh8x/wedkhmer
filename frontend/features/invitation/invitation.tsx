"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MapPin } from "lucide-react";
import { dictionaries } from "@/i18n";
import { formatDate, formatTime, toInstant } from "@/lib/dates";
import { cn, isMapsUrl } from "@/lib/utils";
import type { Guest, Locale, Template, Wedding, WeddingEvent } from "@/types";
import { Cover } from "./cover";
import { Blessing, Countdown, RsvpForm, Wishes } from "./interactive";
import { allowedLocales, names, pick, themeVars, withDesign } from "./model";
import { Envelope } from "./envelope";
import { MusicToggle, useMusic } from "./music";
import { Divider } from "./ornaments";

type Props = { wedding: Wedding; template: Template; initialLang: Locale; guest?: Guest; live?: boolean; opening?: boolean; replies?: boolean };

/** Declared outside Invitation: a component created during render would remount the forms and lose what a guest typed. */
function Section({ title, children, alt, headFont, ornament }: { title?: string; children: React.ReactNode; alt?: boolean; headFont: string; ornament: Template["config"]["ornament"] }) {
  return <section className={cn("px-6 py-14", alt && "bg-[var(--i-surface)]")}><div className="mx-auto max-w-2xl">
    {title && <><h2 className={cn(headFont, "text-center text-[var(--i-primary)]")}>{title}</h2><Divider kind={ornament} className="mx-auto mb-9 mt-3 w-40 text-[var(--i-accent)]" /></>}
    {children}</div></section>;
}

export function Invitation({ wedding: w, template: base, initialLang, guest, live = false, opening = false, replies = true }: Props) {
  const template = withDesign(base, w);
  const music = useMusic(w.music);
  const langs = allowedLocales(w.language);
  const [chosen, setLang] = useState<Locale | null>(null);
  const lang = chosen && langs.includes(chosen) ? chosen : langs.includes(initialLang) ? initialLang : langs[0];
  const [open, setOpen] = useState(!opening);
  const t = dictionaries[lang].inv;
  const { ornament, events: eventStyle } = template.config;
  const anim = w.animation ?? template.config.animation;
  const n = names(w, lang);
  const events = [...w.events].filter((e) => e.date || e.name || e.nameKm).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const next = events.find((e) => e.date);
  const gallery = w.photos.filter((p) => p.role !== "couple");
  const message = pick(lang, w.message.en, w.message.km);
  const headFont = lang === "km" ? "font-moul text-xl leading-[2]" : "font-display text-3xl";
  const look = { headFont, ornament };
  const label = `${n.bride} ${lang === "km" ? t.and : "&"} ${n.groom}`;
  // play() must run inside the tap itself, or phones block the sound.
  const enter = () => { music.play(); setOpen(true); window.scrollTo(0, 0); };
  const MapLink = ({ e }: { e: WeddingEvent }) => (isMapsUrl(e.mapsUrl) ? <a href={e.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-2 underline decoration-[var(--i-accent)] underline-offset-4"><MapPin className="size-4" />{t.map}</a> : null);
  const body = (e: WeddingEvent) => <>
    <h3 className={cn(lang === "km" ? "font-khmer-serif text-lg font-bold leading-loose" : "font-display text-2xl", "text-[var(--i-primary)]")}>{pick(lang, e.name, e.nameKm)}</h3>
    {e.venue && <p className="mt-1 font-semibold">{e.venue}</p>}{e.address && <p className="opacity-80">{e.address}</p>}
    {e.description && <p className="mt-2 opacity-80">{e.description}</p>}<MapLink e={e} />
  </>;
  const time = (e: WeddingEvent) => [formatTime(e.start, lang), e.end && formatTime(e.end, lang)].filter(Boolean).join(" – ");
  const sameDay = new Set(events.map((e) => e.date)).size === 1;

  return (
    <div lang={lang} className={cn("@container relative bg-[var(--i-bg)] text-[var(--i-ink)]", lang === "km" ? "font-khmer leading-[1.9]" : "font-sans leading-relaxed")} style={themeVars(template, w.colors, w.design)}>
      <div inert={!open} className={cn(!open && "h-[100dvh] overflow-hidden")}>
        {langs.length > 1 && <div className="flex justify-end gap-1 px-4 pt-3 text-sm">{langs.map((l) => <button key={l} onClick={() => setLang(l)} aria-pressed={l === lang} className={cn("min-h-9 px-3", l === lang ? "border-b-2 border-[var(--i-accent)]" : "opacity-70")}>{l === "km" ? "ខ្មែរ" : "English"}</button>)}</div>}
        <div className="px-4 pb-6 pt-3 text-center @3xl:py-10">
          {guest && <p className={cn(headFont, "mb-4 !text-xl text-[var(--i-primary)]")} data-testid="greeting">{t.dear} {lang === "km" && guest.household ? guest.household : guest.name}</p>}
          <div className="mx-auto max-w-[30rem] shadow-[0_30px_60px_-30px_rgba(0,0,0,.55)]"><Cover wedding={w} template={template} lang={lang} /></div>
        </div>
        <Section {...look}>
          {message && <p className="mx-auto max-w-xl whitespace-pre-wrap text-center text-lg [overflow-wrap:anywhere]">{message}</p>}
          {(w.brideParents || w.groomParents) && <div className="mt-10 grid gap-6 text-center @xl:grid-cols-2">
            {([[t.brideParents, w.brideParents, n.bride], [t.groomParents, w.groomParents, n.groom]] as const).map(([label, p, child]) => p && <div key={label}><p className="text-sm opacity-70">{label}</p><p className="font-khmer-serif mt-1">{p}</p><p className="mt-1 text-[var(--i-primary)]">{child}</p></div>)}
          </div>}
        </Section>
        {next && <Section {...look} title={t.countdown} alt><p className="mb-6 text-center">{formatDate(next.date, lang)}</p><Countdown target={toInstant(next.date, next.start)} lang={lang} /></Section>}
        {events.length > 0 && <Section {...look} title={t.schedule}>
          {sameDay && events[0].date && <p className="-mt-4 mb-8 text-center">{formatDate(events[0].date, lang)}</p>}
          {eventStyle === "timeline" && <ol className="relative ml-2 space-y-10 border-l border-[var(--i-accent)] pl-7">{events.map((e) => <li key={e.id} className="relative"><span className="absolute -left-[33px] top-2 size-2.5 rotate-45 bg-[var(--i-accent)]" /><p className="text-sm">{!sameDay && formatDate(e.date, lang) + " · "}{time(e)}</p>{body(e)}</li>)}</ol>}
          {eventStyle === "cards" && <div className="space-y-5">{events.map((e) => <article key={e.id} className="border border-[var(--i-accent)] bg-[var(--i-surface)] p-1.5"><div className="border border-[color-mix(in_srgb,var(--i-accent)_40%,transparent)] p-6 text-center">{!sameDay && <p>{formatDate(e.date, lang)}</p>}<p className="text-sm">{time(e)}</p>{body(e)}</div></article>)}</div>}
          {eventStyle === "ledger" && <div className="divide-y divide-[color-mix(in_srgb,var(--i-accent)_55%,transparent)] border-y border-[var(--i-accent)]">{events.map((e) => <article key={e.id} className="grid gap-2 py-6 @lg:grid-cols-[11rem_1fr]"><div>{!sameDay && <p>{formatDate(e.date, lang)}</p>}<p className="text-[var(--i-primary)]">{time(e)}</p></div><div>{body(e)}</div></article>)}</div>}
          {eventStyle === "centered" && <div className="space-y-4 text-center">{events.map((e, i) => <article key={e.id}>{i > 0 && <Divider kind={ornament} className="mx-auto mb-4 w-24 text-[var(--i-accent)]" />}{!sameDay && <p>{formatDate(e.date, lang)}</p>}<p className="text-sm">{time(e)}</p>{body(e)}</article>)}</div>}
        </Section>}
        {gallery.length > 0 && <Section {...look} title={t.photos} alt><div className="columns-2 gap-3 @xl:columns-3">{gallery.map((p) => <img key={p.id} src={p.src} alt="" loading="lazy" className="mb-3 w-full border border-[color-mix(in_srgb,var(--i-accent)_50%,transparent)]" />)}</div></Section>}
        {replies && <Section {...look} title={t.rsvp}><RsvpForm lang={lang} live={live} guest={guest} /></Section>}
        {w.qr && <Section {...look} title={t.blessing} alt><Blessing qr={w.qr} lang={lang} live={live} guest={guest} replies={replies} /></Section>}
        {replies && <Section {...look} title={t.wishes}><Wishes lang={lang} live={live} guest={guest} /></Section>}
        <footer className="border-t border-[var(--i-accent)] px-6 py-10 text-center"><p>{t.withLove}</p><p className={cn(headFont, "mt-2 text-[var(--i-primary)]")}>{n.bride} {lang === "km" ? t.and : "&"} {n.groom}</p><p className="mt-6 text-xs opacity-60">WedKhmer</p></footer>
      </div>
      <AnimatePresence>{!open && (anim === "envelope"
        ? <Envelope key="e" lang={lang} label={label} initials={[n.bride, n.groom]} guest={guest} ornament={ornament} onOpen={enter} />
        : <Opening key="o" anim={anim} lang={lang} label={label} guest={guest} ornament={ornament} onOpen={enter} />)}</AnimatePresence>
      {open && music.available && <MusicToggle music={music} lang={lang} />}
      {open && opening && (anim === "petals" || anim === "envelope") && <Petals />}
    </div>
  );
}

/** A closed card: two leaves meeting at a seal. The one orchestrated moment on the page. */
function Opening({ anim, lang, label, guest, ornament, onOpen }: { anim: string; lang: Locale; label: string; guest?: Guest; ornament: Template["config"]["ornament"]; onOpen: () => void }) {
  const t = dictionaries[lang].inv;
  const reduce = useReducedMotion();
  const dur = reduce ? 0 : 1.25;
  const gates = anim === "gates" && !reduce;
  const leaf = (side: -1 | 1) => <motion.div aria-hidden className={cn("absolute inset-y-0 w-1/2 bg-[var(--i-bg)]", side < 0 ? "left-0 origin-left border-r" : "right-0 origin-right border-l", "border-[var(--i-accent)]")}
    exit={gates ? { rotateY: side * 105, transition: { duration: dur, ease: [0.6, 0, 0.2, 1] } } : { opacity: 0, transition: { duration: dur * 0.7 } }}>
    <div className="absolute inset-3 border border-[var(--i-accent)] opacity-50" />
    <div className={cn("absolute inset-y-10 flex flex-col justify-around opacity-60", side < 0 ? "right-0" : "left-0")}>{[0, 1, 2].map((i) => <Divider key={i} kind={ornament === "none" ? "line" : ornament} className={cn("w-28 text-[var(--i-accent)]", side < 0 ? "-rotate-90 translate-x-9" : "rotate-90 -translate-x-9")} />)}</div>
  </motion.div>;
  return <motion.div className="fixed inset-0 z-50 overflow-hidden" style={{ perspective: 1600 }} exit={{ pointerEvents: "none", transition: { duration: dur } }} role="dialog" aria-modal="true" aria-label={label}>
    {leaf(-1)}{leaf(1)}
    <motion.div className="absolute inset-0 flex items-center justify-center p-8" exit={{ opacity: 0, scale: anim === "seal" && !reduce ? 1.5 : 1, transition: { duration: dur * 0.45 } }}>
      <div className="w-full max-w-xs border border-[var(--i-accent)] bg-[var(--i-surface)] px-6 py-10 text-center shadow-2xl">
        <Divider kind={ornament} className="mx-auto w-36 text-[var(--i-accent)]" />
        <p className="mt-5 text-sm opacity-80">{guest ? t.dear : t.honoured}</p>
        {guest && <p className="mt-1 text-lg font-semibold">{lang === "km" && guest.household ? guest.household : guest.name}</p>}
        <p className={cn("mt-5 text-[var(--i-primary)]", lang === "km" ? "font-moul text-xl leading-[2]" : "font-display text-4xl leading-tight")}>{label}</p>
        <button onClick={onOpen} autoFocus className="mt-8 min-h-12 rounded-full border-2 border-[var(--i-accent)] bg-[var(--i-primary)] px-7 py-2.5 font-semibold text-[var(--i-bg)] outline-offset-4">{t.open}</button>
      </div>
    </motion.div>
  </motion.div>;
}

function Petals() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">{Array.from({ length: 14 }, (_, i) => <motion.span key={i} className="absolute -top-6 block h-4 w-3 rounded-[100%_0_100%_0] bg-[var(--i-accent)]" style={{ left: `${(i * 37) % 100}%` }}
    initial={{ y: 0, opacity: 0 }} animate={{ y: "110vh", x: [0, 30, -20, 15], rotate: 360, opacity: [0, 0.8, 0.8, 0] }} transition={{ duration: 5 + (i % 4), delay: (i % 7) * 0.25, ease: "linear" }} />)}</div>;
}
