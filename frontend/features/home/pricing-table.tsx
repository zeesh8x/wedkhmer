import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";
import { cn } from "@/lib/utils";
import type { Plan } from "@/types";
export async function PricingTable({ plans }: { plans: Plan[] }) {
  const { t, locale } = await getI18n();
  return <div className="grid border border-gold/60 bg-white md:grid-cols-2 xl:grid-cols-4">{plans.map((p) => <article key={p.id} className={cn("flex flex-col border-b border-gold/40 p-7 last:border-b-0 xl:border-b-0 xl:border-r xl:last:border-r-0", p.featured && "bg-wine text-ivory")}>
    <h3 className="h3">{p.name[locale]}</h3><p className={cn("min-h-7 text-sm text-gold-soft")}>{p.featured ? t.pricing.popular : ""}</p>
    <p className="mt-2"><span className={cn("font-display text-5xl", p.featured ? "text-gold-soft" : "text-wine")}>{p.price_usd ? `$${p.price_usd.toFixed(2)}` : t.common.free}</span></p>
    <p className="text-sm opacity-70">{p.price_usd ? t.common.perWedding : " "}</p>
    <ul className="my-6 flex-1 space-y-2.5 border-t border-gold/40 pt-5">{p.features[locale].map((f) => <li key={f} className="flex gap-2"><Check className="mt-1.5 size-4 shrink-0 text-gold" />{f}</li>)}</ul>
    <Button asChild variant={p.featured ? "gold" : "outline"}><Link href={`/create?plan=${p.id}`}>{t.pricing.start} {p.name[locale]}</Link></Button>
  </article>)}</div>;
}
