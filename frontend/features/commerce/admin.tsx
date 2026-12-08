"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Brand } from "@/components/site/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Stats } from "@/features/dashboard/shell";
import { useI18n } from "@/i18n/provider";
import { api, ApiError, type Order, type PaymentInfo } from "@/lib/api";
import type { Plan } from "@/types";
type Summary = { users: number; weddings: number; published: number; waiting: number; paid: number; revenueUsd: number };

function Review({ order, done }: { order: Order; done: () => void }) {
  const { t } = useI18n(); const a = t.admin;
  const [reference, setReference] = useState(""); const [seen, setSeen] = useState(false); const [note, setNote] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const run = async (path: string, json: object) => { setBusy(true); setError(""); try { await api(`/admin/orders/${order.id}/${path}`, { json }); done(); } catch (e) { setError(e instanceof ApiError ? e.message : t.pay.failed); } finally { setBusy(false); } };
  return <li className="grid gap-5 border border-gold bg-white p-4 md:grid-cols-[14rem_1fr]" data-testid="review">
    {order.hasProof ? <a href={`/api/v1/admin/orders/${order.id}/proof`} target="_blank" rel="noopener"><img src={`/api/v1/admin/orders/${order.id}/proof`} alt={t.pay.screenshot} className="max-h-72 w-full border border-line object-contain" /></a> : <span />}
    <div className="space-y-3"><p className="font-display text-3xl text-wine">${order.amountUsd.toFixed(2)} · {order.plan}</p><p className="[overflow-wrap:anywhere]">{t.pay.orderCode}: <b>{order.code}</b><br />{t.pay.payer}: {order.payerName}<br />{t.pay.bankRef}: {order.bankReference || "—"}<br />{order.email}</p>
      <Field label={a.reference}><Input value={reference} maxLength={60} onChange={(e) => setReference(e.target.value)} /></Field>
      <label className="flex items-start gap-2"><input type="checkbox" className="mt-1.5" checked={seen} onChange={(e) => setSeen(e.target.checked)} />{a.seen}</label>
      <Button disabled={busy || !seen || !/^[A-Za-z0-9-]{4,60}$/.test(reference.trim())} onClick={() => run("approve", { reference: reference.trim(), received: true })}>{a.approve}</Button>
      <Field label={a.reason}><Textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <Button variant="outline" disabled={busy || !note.trim()} onClick={() => run("reject", { note: note.trim() })}>{a.reject}</Button>
      {error && <p role="alert" className="text-red-800">{error}</p>}</div></li>;
}

export function AdminPanel({ plans }: { plans: Plan[] }) {
  const { t, locale } = useI18n(); const a = t.admin;
  const [summary, setSummary] = useState<Summary | null>(null); const [orders, setOrders] = useState<Order[]>([]); const [settings, setSettings] = useState<PaymentInfo | null>(null);
  const [prices, setPrices] = useState<Record<string, string>>(Object.fromEntries(plans.map((p) => [p.id, String(p.price_usd)])));
  const [file, setFile] = useState<File | null>(null); const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try { const [s, o, p] = await Promise.all([api<Summary>("/admin/summary"), api<{ items: Order[] }>("/admin/orders?status=submitted"), api<PaymentInfo>("/admin/payment-settings")]); setSummary(s); setOrders(o.items); setSettings(p); }
    catch { setMessage(t.pay.failed); }
  }, [t]);
  useEffect(() => { void load(); const i = setInterval(() => void load(), 30000); return () => clearInterval(i); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const edit = (k: "recipient" | "bank" | "note", v: string) => setSettings((s) => ({ ...s!, [k]: v }));
  const [test, setTest] = useState("");
  const runTest = async () => { setTest(t.common.loading); try { const r = await api<{ result: keyof typeof a.bank }>("/admin/bakong-test", { method: "POST" }); setTest(a.bank[r.result]); } catch { setTest(t.pay.failed); } };
  async function saveSettings(e: React.FormEvent) {
    e.preventDefault(); if (!confirm(a.confirmQr)) return;
    const f = new FormData(); f.set("recipient", settings!.recipient ?? ""); f.set("bank", settings!.bank ?? ""); f.set("note", settings!.note ?? ""); if (file) f.set("file", file);
    try { const r = await api<PaymentInfo>("/admin/payment-settings", { form: f }); setMessage(r.readable ? a.saved : a.unreadable); setFile(null); await load(); } catch (x) { setMessage(x instanceof ApiError ? x.message : t.pay.failed); }
  }
  return <div><header className="border-b border-line bg-white"><div className="wrap flex h-18 items-center justify-between gap-3"><Brand /><div className="flex items-center gap-3"><Link href="/dashboard">{t.nav.dashboard}</Link><LanguageSwitch /></div></div></header>
    <main className="wrap space-y-12 py-8"><h1 className="h2">{a.title}</h1>
      {message && <p role="status" className="border-l-2 border-gold bg-white p-3">{message}</p>}
      {summary && <Stats items={[{ label: a.waiting, value: summary.waiting }, { label: a.paid, value: summary.paid }, { label: a.revenue, value: `$${summary.revenueUsd.toFixed(2)}` }, { label: a.users, value: summary.users }, { label: a.weddings, value: summary.weddings }, { label: a.published, value: summary.published }]} />}
      <section><h2 className="h3 mb-3">{a.queue}</h2>{orders.length ? <ul className="space-y-4">{orders.map((o) => <Review key={o.id} order={o} done={() => void load()} />)}</ul> : <p className="border border-dashed border-gold p-8 text-center">{a.none}</p>}</section>
      {settings && <section className="max-w-xl"><h2 className="h3 mb-3">{a.receive}</h2>{!settings.configured && <p className="mb-3 border-l-2 border-warning bg-white p-3">{a.notSet}</p>}
        <div className="mb-4 border border-gold bg-white p-4" data-testid="auto-status"><p className="font-semibold">{settings.automatic ? a.autoOn : a.autoOff}</p>{settings.accountId && <p className="text-sm">{settings.qrName} · {settings.accountId}</p>}{!settings.hasToken && <p className="text-sm">{a.bank.no_token}</p>}<Button variant="outline" size="sm" className="mt-2" onClick={runTest}>{a.test}</Button>{test && <p role="status" className="mt-2 text-sm">{test}</p>}</div>
        <form onSubmit={saveSettings} className="space-y-3"><Field label={t.inv.recipient}><Input required maxLength={100} value={settings.recipient ?? ""} onChange={(e) => edit("recipient", e.target.value)} /></Field><Field label={t.inv.bank}><Input required maxLength={80} value={settings.bank ?? ""} onChange={(e) => edit("bank", e.target.value)} /></Field><Field label={a.instructions}><Textarea rows={2} maxLength={300} value={settings.note ?? ""} onChange={(e) => edit("note", e.target.value)} /></Field>
          <Field label={a.qr}><input type="file" accept="image/jpeg,image/png,image/webp" required={!settings.configured} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field><Button type="submit">{t.common.save}</Button></form></section>}
      <section className="max-w-xl"><h2 className="h3 mb-3">{a.prices}</h2>{plans.filter((p) => p.limits?.publish).map((p) => <form key={p.id} className="mb-3 flex items-end gap-3" onSubmit={async (e) => { e.preventDefault(); try { await api(`/admin/plans/${p.id}`, { method: "PUT", json: { price_usd: prices[p.id] } }); setMessage(a.saved); } catch (x) { setMessage(x instanceof ApiError ? x.message : t.pay.failed); } }}><Field label={`${p.name[locale]} (USD)`} className="flex-1"><Input inputMode="decimal" value={prices[p.id]} onChange={(e) => setPrices({ ...prices, [p.id]: e.target.value })} /></Field><Button type="submit" variant="outline">{t.common.save}</Button></form>)}</section>
    </main></div>;
}
