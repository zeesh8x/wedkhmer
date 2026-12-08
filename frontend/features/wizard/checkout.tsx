"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/provider";
import type { Plan, Template } from "@/types";
import { requiredPlan } from "@/lib/studio";
import { useDraft } from "./use-draft";
export function Checkout({ templates, plans }: { templates: Template[]; plans: Plan[] }) {
  const { t, locale } = useI18n(); const c = t.checkout; const d = useDraft();
  if (d === undefined) return <p role="status" className="wrap py-20">{t.common.loading}</p>;
  const x = templates.find((y) => y.slug === d?.wedding.templateSlug); const p = x && d ? plans.find((y) => y.id === requiredPlan(x, d.wedding)) : undefined;
  return <div className="wrap max-w-2xl py-16"><h1 className="h1">{c.title}</h1>
    {!x || !p ? <><p className="my-6">{c.empty}</p><Button asChild><Link href="/create">{t.nav.create}</Link></Button></> : <>
      <dl className="my-8 divide-y divide-line border-y border-gold">{[[c.design, x.name[locale]], [c.plan, p.name[locale]], [c.total, p.price_usd ? `$${p.price_usd.toFixed(2)}` : t.common.free]].map(([k, v]) => <div key={k} className="flex justify-between py-4"><dt>{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
      <p role="status" className="border-l-2 border-warning bg-white p-4">{c.notReady}</p>
      <div className="mt-7 flex flex-wrap gap-3"><Button asChild><Link href="/register?next=/checkout">{t.auth.register}</Link></Button><Button asChild variant="outline"><Link href="/login?next=/checkout">{t.auth.login}</Link></Button><Button asChild variant="outline"><Link href="/i/draft">{c.viewDraft}</Link></Button><Button asChild variant="outline"><Link href="/create?step=7">{c.back}</Link></Button></div></>}
  </div>;
}
