"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Download, Eye, PenLine, Send, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Cover } from "@/features/invitation/cover";
import { pick } from "@/features/invitation/model";
import { useI18n } from "@/i18n/provider";
import { telegramUrl, whatsappUrl } from "@/lib/csv";
import { formatDate, formatTime, num, toInstant } from "@/lib/dates";
import { summarize } from "@/lib/rsvp";
import { useDemoStore } from "@/mocks/demo-store";
import { demoViews, demoWedding as w } from "@/mocks/wedding";
import type { Template } from "@/types";
import { exportGuests, totals } from "./shared";
import { PageHead, Stats } from "./shell";
export function Overview({ template }: { template: Template }) {
  const { t, locale } = useI18n(); const d = t.dash; const store = useDemoStore();
  const [origin, setOrigin] = useState(""); const [now, setNow] = useState(0);
  useEffect(() => { setOrigin(location.origin); setNow(Date.now()); }, []);
  const s = summarize(store.guests, store.rsvps);
  const path = `/i/${w.slug}`;
  const upcoming = w.events.filter((e) => toInstant(e.date, e.start) > now);
  const days = now && upcoming[0] ? Math.ceil((toInstant(upcoming[0].date, upcoming[0].start) - now) / 86400000) : null;
  const n = (v: number) => num(v, locale);
  const replies = [...store.rsvps].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4);
  return <>
    <PageHead title={locale === "km" ? `${w.brideNameKm} ${t.inv.and} ${w.groomNameKm}` : `${w.brideName} & ${w.groomName}`}>{days !== null && <p><span className="font-display text-3xl text-wine">{n(days)}</span> {d.daysLeft}</p>}</PageHead>
    <div className="grid gap-8 xl:grid-cols-[1fr_15rem]">
      <div className="space-y-8">
        <Stats items={[{ label: d.views, value: n(demoViews.reduce((a, b) => a + b, 0)), note: t.common.demo }, { label: d.invited, value: n(s.invited) }, { label: d.confirmed, value: n(s.expected) }, { label: d.pending, value: n(s.pending) }, { label: d.reported, value: <span className="text-2xl">{totals(store.blessings, locale)}</span>, note: d.unverified }, { label: d.upcoming, value: n(upcoming.length) }]} />
        <section><h2 className="h3 mb-3">{d.quick}</h2><div className="flex flex-wrap gap-2">
          <CopyButton path={path} variant="primary" />
          <Button asChild variant="outline"><a href={telegramUrl(origin + path, d.shareText)} target="_blank" rel="noopener noreferrer"><Send />{d.share}</a></Button>
          <Button asChild variant="outline"><a href={whatsappUrl(`${d.shareText} ${origin + path}`)} target="_blank" rel="noopener noreferrer"><Send />{d.shareWa}</a></Button>
          <Button asChild variant="outline"><Link href="/create?step=6"><PenLine />{d.editDesign}</Link></Button>
          <Button asChild variant="outline"><Link href="/dashboard/guests?add=1"><UserPlus />{d.addGuest}</Link></Button>
          <Button asChild variant="outline"><Link href={path}><Eye />{d.view}</Link></Button>
          <Button variant="outline" onClick={() => exportGuests(store.guests, store.rsvps, t)}><Download />{d.report}</Button>
        </div></section>
        <div className="grid gap-8 md:grid-cols-2">
          <section><h2 className="h3 mb-2">{d.replies}</h2>{replies.length ? <ul className="divide-y divide-line border-y border-line">{replies.map((r) => { const g = store.guests.find((x) => x.id === r.guestId); return g && <li key={r.guestId} className="py-3"><p className="flex justify-between gap-3"><Link className="font-semibold" href={`/dashboard/guests/${g.id}`}>{g.name}</Link><span className={r.attending ? "text-success" : "text-muted"}>{r.attending ? `${d.accepted} (${n(r.count)})` : d.declinedS}</span></p>{r.message && <p className="text-sm text-muted">{r.message}</p>}</li>; })}</ul> : <p className="text-muted">{d.noReplies}</p>}</section>
          <section><h2 className="h3 mb-2">{d.upcoming}</h2><ul className="divide-y divide-line border-y border-line">{upcoming.map((e) => <li key={e.id} className="py-3"><p className="font-semibold">{pick(locale, e.name, e.nameKm)}</p><p className="text-sm text-muted">{formatDate(e.date, locale)}, {formatTime(e.start, locale)}</p></li>)}</ul></section>
        </div>
      </div>
      <Link href={path} aria-label={d.view} className="mx-auto block w-full max-w-60 self-start border border-gold bg-white p-2 shadow-xl"><div aria-hidden><Cover wedding={w} template={template} lang={locale} /></div></Link>
    </div>
  </>;
}
