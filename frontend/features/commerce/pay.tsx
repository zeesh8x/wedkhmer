"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Field, Input } from "@/components/ui/field";
import { useI18n } from "@/i18n/provider";
import { api, ApiError, type CheckoutInfo, type Order, type PaymentInfo, type Saved } from "@/lib/api";
import { loadDraft, syncDraft } from "@/lib/draft";
import type { Plan } from "@/types";

type Data = { saved: Saved; info: CheckoutInfo; payment: PaymentInfo };
export function Pay({ plans, weddingId }: { plans: Plan[]; weddingId?: string }) {
  const { t, locale } = useI18n(); const p = t.pay;
  const [data, setData] = useState<Data | null | undefined>(undefined);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [payer, setPayer] = useState(""); const [reference, setReference] = useState(""); const [file, setFile] = useState<File | null>(null);
  const explain = (e: unknown) => (e instanceof ApiError && [402, 409, 413, 415, 422].includes(e.status) ? `${p.failed} (${e.message})` : p.failed);
  const load = useCallback(async () => {
    try {
      await syncDraft();
      const id = weddingId ?? (await loadDraft())?.remote?.id;
      if (!id) return setData(null);
      const [saved, info, payment] = await Promise.all([api<Saved>(`/weddings/${id}`), api<CheckoutInfo>(`/weddings/${id}/checkout`), api<PaymentInfo>("/payment-info")]);
      setData({ saved, info, payment }); setError("");
    } catch (e) { setError(explain(e)); setData((d) => d ?? null); }
  }, [weddingId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [load]);
  const waiting = data?.info.order?.status === "submitted";
  useEffect(() => { if (!waiting) return; const i = setInterval(() => void load(), 20000); return () => clearInterval(i); }, [waiting, load]);
  // While a one-time code is on screen, ask every few seconds whether the money has arrived.
  const watching = data?.payment.automatic && data.info.order && data.info.order.status !== "paid" && data.info.order.qrExpiresAt ? data.info.order.id : null;
  const [unreachable, setUnreachable] = useState(false); const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    if (!watching) return;
    let stopped = false, next: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try { const o = await api<Order>(`/orders/${watching}/status`); if (stopped) return; setUnreachable(o.bankReachable === false); setClock(Date.now()); if (o.status === "paid") return void load(); }
      catch { if (!stopped) setUnreachable(true); }
      if (!stopped) next = setTimeout(() => void poll(), 4000);
    };
    next = setTimeout(() => void poll(), 1500);
    return () => { stopped = true; clearTimeout(next); };
  }, [watching, load]);
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setError(""); try { await fn(); await load(); } catch (e) { setError(explain(e)); } finally { setBusy(false); } };
  const shell = (body: React.ReactNode) => <div className="wrap max-w-2xl py-12"><h1 className="h1 mb-8">{t.checkout.title}</h1>{error && <p role="alert" className="mb-5 border-l-2 border-red-700 bg-red-50 p-3 text-red-900">{error}</p>}{body}</div>;
  if (data === undefined) return shell(<p role="status">{t.common.loading}</p>);
  if (data === null) return shell(<><p className="mb-5">{t.checkout.empty}</p><Button asChild><Link href="/create">{t.nav.create}</Link></Button></>);

  const { saved, info, payment } = data; const w = saved.wedding; const order = info.order;
  const planName = (id: string) => plans.find((x) => x.id === id)?.name[locale] ?? id;
  const open = order && (order.status === "pending" || order.status === "rejected") && info.options.some((o) => o.plan === order.plan);
  const live = saved.publicSlug ? `/i/${saved.publicSlug}` : null;
  const expired = !order?.qrExpiresAt || Date.parse(order.qrExpiresAt) < clock;
  const code = order ? `/api/v1/orders/${order.id}/qr.png?v=${encodeURIComponent(order.qrExpiresAt ?? "")}` : "";
  const proofForm = order && (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!payer.trim() || !file) return setError(p.need); const f = new FormData(); f.set("payer_name", payer.trim()); f.set("bank_reference", reference.trim()); f.set("file", file); void run(() => api<Order>(`/orders/${order!.id}/proof`, { form: f })); }}>
          <Field label={p.payer}><Input maxLength={100} value={payer} onChange={(e) => setPayer(e.target.value)} /></Field>
          <Field label={`${p.bankRef} (${t.common.optional})`}><Input maxLength={60} value={reference} onChange={(e) => setReference(e.target.value)} /></Field>
          <Field label={p.screenshot}><input type="file" accept="image/jpeg,image/png,image/webp" className="block w-full" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
          <Button type="submit" size="lg" disabled={busy}>{p.submit}</Button>
        </form>
  );
  return shell(<div className="space-y-8">
    <p className="h3">{[w.brideName || w.brideNameKm, w.groomName || w.groomNameKm].filter(Boolean).join(" & ") || t.cloud.untitled}</p>
    {info.covered && <section className="border border-gold bg-white p-5" data-testid="publish-panel">
      <p className="font-semibold">{p.paidFor} {planName(info.paid!)}</p>
      {live ? <><p className="my-2">{saved.unpublishedChanges ? p.changes : p.isLive}</p><div className="flex flex-wrap items-start gap-2">{saved.unpublishedChanges && <Button disabled={busy} onClick={() => run(() => api(`/weddings/${saved.id}/publish`, { method: "POST" }))}>{p.republish}</Button>}<CopyButton path={live} /><Button asChild variant="outline"><a href={live} target="_blank" rel="noopener" data-testid="live-link">{p.view}</a></Button><Button asChild variant="gold"><Link href={`/dashboard/guests?wedding=${saved.id}`}>{t.dash.nav.guests}</Link></Button></div>
        <Button variant="link" className="mt-4 text-muted" disabled={busy} onClick={() => { if (confirm(p.unpublishConfirm)) void run(() => api(`/weddings/${saved.id}/publish`, { method: "DELETE" })); }}>{p.unpublish}</Button></>
        : <><p className="my-3">{p.ready}</p><Button size="lg" disabled={busy} onClick={() => run(() => api(`/weddings/${saved.id}/publish`, { method: "POST" }))}>{p.publish}</Button></>}
    </section>}
    {waiting ? <section role="status" className="border-l-2 border-warning bg-white p-5" data-testid="waiting"><h2 className="h3">{p.waitingTitle}</h2><p className="mt-2">{p.waiting}</p><p className="mt-2 font-semibold">{p.orderCode}: {order!.code} · ${order!.amountUsd.toFixed(2)}</p><Button variant="outline" className="mt-4" onClick={() => void load()}>{p.refresh}</Button></section>
    : info.options.length > 0 && !payment.configured ? <p role="status" className="border-l-2 border-warning bg-white p-4">{p.closed}</p>
    : info.options.length > 0 && <>
      <section><h2 className="h3 mb-3">{info.covered ? p.upgrade : p.choose}</h2><div className="space-y-2">{info.options.map((o) => <div key={o.plan} className="flex flex-wrap items-center justify-between gap-3 border border-line bg-white p-4"><div><p className="font-semibold">{planName(o.plan)} · ${o.amountUsd.toFixed(2)}</p><p className="text-sm text-muted">{plans.find((x) => x.id === o.plan)?.features[locale].join(" · ")}</p></div>
        <Button variant={open && order!.plan === o.plan ? "gold" : "outline"} disabled={busy} aria-pressed={!!open && order!.plan === o.plan} onClick={() => run(() => api(`/weddings/${saved.id}/orders`, { json: { plan: o.plan } }))}>{open && order!.plan === o.plan ? t.common.selected : t.common.select}</Button></div>)}</div></section>
      {open && <section className="border-t border-gold pt-6" data-testid="pay-panel">
        {order!.status === "rejected" && <p role="alert" className="mb-5 border-l-2 border-red-700 bg-red-50 p-3 text-red-900">{p.rejected} {order!.note}</p>}
        {payment.automatic ? <>
          <div className="grid gap-6 sm:grid-cols-[15rem_1fr]">
            <div>{expired ? <div className="grid aspect-square place-content-center gap-3 border border-dashed border-gold bg-white p-4 text-center"><p>{p.expired}</p><Button disabled={busy} onClick={() => run(() => api(`/orders/${order!.id}/qr`, { method: "POST" }))}>{p.newCode}</Button></div>
              : <><div className="border border-gold bg-white p-3"><img src={code} alt="KHQR" className="w-full" data-testid="auto-qr" /></div><Button asChild variant="outline" className="mt-2 w-full"><a href={code} download={`khqr-${order!.code}.png`}>{p.saveQr}</a></Button></>}</div>
            <div><p className="text-sm text-muted">{p.amount}</p><p className="font-display text-4xl text-wine">${order!.amountUsd.toFixed(2)}</p><p className="mt-3 text-sm text-muted">{t.inv.recipient}</p><p className="font-semibold">{payment.recipient}</p><p>{payment.bank}</p><p className="mt-3 text-sm text-muted">{p.orderCode}</p><p className="font-mono text-xl font-semibold" data-testid="order-code">{order!.code}</p></div>
          </div>
          <p className="my-4">{p.autoHow}</p>
          <p role="status" className={`border-l-2 p-3 ${unreachable ? "border-warning bg-[#FBF1DC]" : "border-success bg-white"}`} data-testid="watching">{unreachable ? p.unreachable : p.listening}</p>
          {order!.note && order!.status === "pending" && <p role="alert" className="mt-3 border-l-2 border-warning bg-white p-3">{p.mismatch}</p>}
          <details className="mt-6 border-t border-line pt-4"><summary className="cursor-pointer font-semibold">{p.notDetected}</summary><p className="my-3 text-sm text-muted">{p.fallback}</p>{proofForm}</details>
        </> : <>
          <div className="grid gap-6 sm:grid-cols-[15rem_1fr]">
          <div className="border border-gold bg-white p-3"><img src={`/api/v1/payment-info/qr?v=${payment.version}`} alt="KHQR" className="w-full" /></div>
          <div><p className="text-sm text-muted">{p.amount}</p><p className="font-display text-4xl text-wine">${order!.amountUsd.toFixed(2)}</p><p className="mt-3 text-sm text-muted">{t.inv.recipient}</p><p className="font-semibold">{payment.recipient}</p><p>{payment.bank}</p><p className="mt-3 text-sm text-muted">{p.remark}</p><p className="font-mono text-xl font-semibold" data-testid="order-code">{order!.code}</p>{payment.note && <p className="mt-3 whitespace-pre-wrap text-sm">{payment.note}</p>}</div>
        </div>
        <p className="my-5">{p.how}</p>
          {proofForm}
        </>}
        <p className="mt-4 text-sm text-muted"><Link href="/refunds" className="underline">{p.refunds}</Link></p>
      </section>}
    </>}
    <div className="flex flex-wrap gap-3 border-t border-line pt-5"><Button asChild variant="outline"><Link href="/create?step=7">{t.checkout.back}</Link></Button><Button asChild variant="link"><Link href="/dashboard">{t.nav.dashboard}</Link></Button></div>
  </div>);
}
