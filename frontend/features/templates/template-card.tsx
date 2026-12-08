"use client";
import Link from "next/link";
import { Crown, Heart } from "lucide-react";
import { Cover } from "@/features/invitation/cover";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/mocks/demo-store";
import type { Template, Wedding } from "@/types";
export function FavouriteButton({ slug }: { slug: string }) {
  const { t } = useI18n();
  const { favourites, update } = useDemoStore();
  const on = favourites.includes(slug);
  return <button type="button" aria-pressed={on} aria-label={on ? t.common.unfavourite : t.common.favourite} onClick={() => update((s) => ({ favourites: s.favourites.includes(slug) ? s.favourites.filter((x) => x !== slug) : [...s.favourites, slug] }))} className="grid size-11 shrink-0 place-items-center hover:bg-cream"><Heart className={cn("size-5 text-wine", on && "fill-wine")} /></button>;
}
export const priceLabel = (price: number, free: string) => (price ? `$${price.toFixed(2)}` : free);
export function TemplateCard({ template, wedding, price, footer, selected }: { template: Template; wedding: Wedding; price: number; footer?: React.ReactNode; selected?: boolean }) {
  const { locale, t } = useI18n();
  const lang = wedding.language === "both" ? locale : wedding.language;
  return <article className="group flex flex-col" data-testid="template-card">
    <Link href={`/templates/${template.slug}`} aria-label={`${t.common.preview}: ${template.name[locale]}`} className={cn("relative block border border-line bg-white p-2 transition-colors hover:border-gold", selected && "border-wine ring-2 ring-wine")}>
      <div aria-hidden><Cover wedding={{ ...wedding, templateSlug: template.slug, colors: selected ? wedding.colors : undefined, design: selected ? wedding.design : undefined }} template={template} lang={lang} /></div>
      {(template.plan === "premium" || template.plan === "royal") && <span title={t.common.premium} className="absolute -top-px right-4 flex h-9 w-7 items-start justify-center bg-gold pt-1.5 text-wine-dark [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)]"><Crown className="size-4" /><span className="sr-only">{t.common.premium}</span></span>}
    </Link>
    <div className="mt-3 flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="h3 !text-xl">{template.name[locale]}</h3><p className="text-sm text-muted">{t.categories[template.category]}</p><p className="font-semibold text-wine">{priceLabel(price, t.common.free)}</p></div><FavouriteButton slug={template.slug} /></div>
    {footer}
  </article>;
}
