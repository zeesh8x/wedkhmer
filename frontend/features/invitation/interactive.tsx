"use client";
/* eslint-disable @next/next/no-img-element */
import { createContext, useContext, useEffect, useState } from "react";
import { Check } from "lucide-react";
import { dictionaries } from "@/i18n";
import { countdown, num } from "@/lib/dates";
import { validateRsvp } from "@/lib/rsvp";
import { uid } from "@/lib/utils";
import { useDemoStore } from "@/mocks/demo-store";
import type { Guest, Locale, QrCode } from "@/types";

const field = "w-full border border-[color-mix(in_srgb,var(--i-ink)_30%,transparent)] bg-transparent px-3 py-2.5 text-base outline-none focus-visible:border-[var(--i-accent)] focus-visible:ring-2 focus-visible:ring-[var(--i-accent)]";
const button = "min-h-11 bg-[var(--i-primary)] px-6 py-2.5 font-semibold text-[var(--i-bg)] transition-opacity hover:opacity-90 disabled:opacity-50";
export type Live = { lang: Locale; live: boolean; guest?: Guest };
export type Reply = { attending: boolean; count: number; names: string[]; message: string };
/** Where replies go for a published invitation. Without one, the demo store in this browser is used. */
export type ReplySource = { rsvp: Reply | null; saveRsvp: (r: Reply) => Promise<void>; reportGift: (g: { name: string; amount: number | null; currency: "USD" | "KHR"; message: string }) => Promise<void>; wishes: { id: string; name: string; text: string }[]; postWish: (name: string, text: string) => Promise<void> };
export const Replies = createContext<ReplySource | null>(null);

export function Countdown({ target, lang }: { target: number; lang: Locale }) {
  const t = dictionaries[lang].inv;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  if (now !== null && now >= target) return <p className="text-center text-xl">{t.started}</p>;
  const c = now === null ? null : countdown(target, now);
  return <div className="mx-auto grid max-w-sm grid-cols-4 text-center" role="timer">
    {(["days", "hours", "minutes", "seconds"] as const).map((u) => <div key={u} className="border-l border-[var(--i-accent)] first:border-l-0">
      <div className="font-display text-4xl tabular-nums text-[var(--i-primary)]">{c ? num(c[u], lang) : "–"}</div><div className="mt-1 text-xs opacity-75">{t[u]}</div></div>)}
  </div>;
}

export function RsvpForm({ lang, live, guest }: Live) {
  const t = dictionaries[lang].inv;
  const store = useDemoStore(); const source = useContext(Replies);
  const mine = source ? source.rsvp : guest && store.rsvps.find((r) => r.guestId === guest.id);
  const [busy, setBusy] = useState(false);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [count, setCount] = useState(1);
  const [names, setNames] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  if (!live) return <p className="text-center opacity-75">{t.previewOnly}</p>;
  if (!guest) return <p className="mx-auto max-w-sm text-center opacity-85">{t.rsvpPersonal}</p>;
  if (mine && !editing) return <div role="status" className="text-center"><Check className="mx-auto mb-2 text-[var(--i-accent)]" /><p>{t.sent}</p>
    <p className="mt-1 font-semibold">{mine.attending ? `${t.attend} (${num(mine.count, lang)})` : t.decline}</p>
    <button className="mt-4 underline underline-offset-4" onClick={() => { setAttending(mine.attending); setCount(mine.count || 1); setNames(mine.names.join("\n")); setMessage(mine.message); setEditing(true); }}>{t.change}</button></div>;
  return <form className="mx-auto max-w-sm space-y-4" onSubmit={async (e) => {
    e.preventDefault();
    if (attending === null) return setError(t.choose);
    const list = names.split("\n").map((s) => s.trim()).filter(Boolean);
    const bad = validateRsvp(guest, attending, count) ?? (attending && list.length > count ? "overLimit" : null);
    if (bad) return setError(t[bad]);
    const reply = { attending, count: attending ? count : 0, names: attending ? list : [], message: message.trim() };
    if (source) { setBusy(true); try { await source.saveRsvp(reply); } catch { setError(t.sendError); return; } finally { setBusy(false); } }
    else store.update((s) => ({ rsvps: [...s.rsvps.filter((r) => r.guestId !== guest.id), { guestId: guest.id, ...reply, at: new Date().toISOString() }] }));
    setError(""); setEditing(false);
  }}>
    <div className="grid gap-2" role="radiogroup">
      {[true, false].map((v) => <button type="button" role="radio" aria-checked={attending === v} key={String(v)} onClick={() => { setAttending(v); setError(""); }}
        className={`min-h-11 border px-4 py-2.5 ${attending === v ? "border-[var(--i-primary)] bg-[var(--i-primary)] text-[var(--i-bg)]" : "border-[var(--i-accent)]"}`}>{v ? t.attend : t.decline}</button>)}
    </div>
    {attending && <>
      <label className="block">{t.count}<span className="block text-sm opacity-75">{t.upTo} {num(guest.maxAttendees, lang)}</span>
        <select className={`${field} mt-1`} value={count} onChange={(e) => setCount(+e.target.value)}>{Array.from({ length: guest.maxAttendees }, (_, i) => <option key={i} value={i + 1} className="text-black">{num(i + 1, lang)}</option>)}</select></label>
      {guest.askNames && <label className="block">{t.names}<textarea rows={3} maxLength={600} className={`${field} mt-1`} value={names} onChange={(e) => setNames(e.target.value)} /></label>}
    </>}
    <label className="block">{t.message}<textarea rows={2} maxLength={500} className={`${field} mt-1`} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
    {error && <p role="alert" className="border-l-2 border-[var(--i-accent)] pl-3">{error}</p>}
    <button className={`${button} w-full`} disabled={busy}>{t.send}</button>
  </form>;
}

export function Blessing({ qr, lang, live, guest, replies = true }: Live & { qr: QrCode; replies?: boolean }) {
  const t = dictionaries[lang].inv;
  const store = useDemoStore(); const source = useContext(Replies);
  const [name, setName] = useState(guest?.name ?? "");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"USD" | "KHR">("USD");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<{ error?: string; ok?: boolean }>({});
  return <div className="mx-auto max-w-sm text-center">
    <p className="mb-5 opacity-85">{qr.note || t.scan}</p>
    <div className="mx-auto w-60 border border-[var(--i-accent)] bg-white p-3"><img src={qr.src} alt="KHQR" className="aspect-square w-full object-contain" /></div>
    <p className="mt-4 text-sm opacity-75">{t.recipient}</p><p className="font-semibold">{qr.recipient}</p>
    {qr.bank && <p className="text-sm opacity-85">{t.bank}: {qr.bank}</p>}
    {qr.isSample && <p className="mt-2 text-sm text-[var(--i-primary)]">{t.sampleQr}</p>}
    {qr.note && <p className="mt-3 text-sm opacity-75">{t.scan}</p>}
    {live && replies && <details className="mt-6 text-left"><summary className="cursor-pointer text-center underline underline-offset-4">{t.report}</summary>
      {state.ok ? <p role="status" className="mt-4 text-center">{t.reportSent}</p> :
      <form className="mt-4 space-y-3" onSubmit={async (e) => {
        e.preventDefault();
        const v = amount.trim() ? Number(amount) : null;
        if (!name.trim()) return setState({ error: t.wishError });
        if (v !== null && !(v > 0 && v < 1e10)) return setState({ error: t.amountError });
        if (v === null && !message.trim()) return setState({ error: t.needSomething });
        const gift = { name: name.trim(), amount: v, currency, message: message.trim() };
        if (source) { try { await source.reportGift(gift); } catch { return setState({ error: t.sendError }); } }
        else store.update((s) => ({ blessings: [{ id: uid(), ...gift, at: new Date().toISOString(), verification_status: "unverified" as const }, ...s.blessings] }));
        setState({ ok: true });
      }}>
        <p className="text-sm opacity-75">{t.reportNote}</p>
        <label className="block">{t.yourName}<input className={`${field} mt-1`} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <div className="flex items-end gap-2"><label className="block flex-1">{t.amount}<input inputMode="decimal" className={`${field} mt-1`} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <select aria-label="USD / KHR" className={`${field} !w-24`} value={currency} onChange={(e) => setCurrency(e.target.value as "USD")}><option className="text-black">USD</option><option className="text-black">KHR</option></select></div>
        <label className="block">{t.message}<textarea rows={2} maxLength={500} className={`${field} mt-1`} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
        {state.error && <p role="alert">{state.error}</p>}
        <button className={`${button} w-full`}>{t.reportSend}</button>
      </form>}
    </details>}
  </div>;
}

export function Wishes({ lang, live, guest }: Live) {
  const t = dictionaries[lang].inv;
  const store = useDemoStore(); const source = useContext(Replies);
  const list = source ? source.wishes : store.wishes;
  const [name, setName] = useState(guest?.name ?? "");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  if (!live) return <p className="text-center opacity-75">{t.previewOnly}</p>;
  return <div className="mx-auto max-w-md">
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault();
      if (!name.trim() || !text.trim()) return setError(t.wishError);
      if (source) { try { await source.postWish(name.trim(), text.trim()); } catch { return setError(t.sendError); } }
      else store.update((s) => ({ wishes: [{ id: uid(), name: name.trim(), text: text.trim(), at: new Date().toISOString() }, ...s.wishes] }));
      setText(""); setError("");
    }}>
      <label className="block">{t.yourName}<input className={`${field} mt-1`} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="block">{t.wish}<textarea rows={3} maxLength={500} className={`${field} mt-1`} value={text} onChange={(e) => setText(e.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      <button className={button}>{t.wishSend}</button>
    </form>
    {list.length ? <ul className="mt-8 divide-y divide-[color-mix(in_srgb,var(--i-accent)_45%,transparent)]">{list.map((w) => <li key={w.id} className="py-4"><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{w.text}</p><p className="mt-1 text-sm opacity-70">{w.name}</p></li>)}</ul> : <p className="mt-6 opacity-75">{t.wishEmpty}</p>}
    {!source && <p className="mt-6 text-sm opacity-60">{t.demoNote}</p>}
  </div>;
}
