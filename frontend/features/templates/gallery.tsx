"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { useI18n } from "@/i18n/provider";
import { useDemoStore } from "@/mocks/demo-store";
import { demoWedding } from "@/mocks/wedding";
import { priceOf } from "@/services/catalog";
import type { Plan, Template } from "@/types";
import { TemplateCard, priceLabel } from "./template-card";
const none = { price: "", style: "", category: "", language: "", fav: false };
export function Gallery({ templates, plans }: { templates: Template[]; plans: Plan[] }) {
  const { t, locale } = useI18n();
  const { favourites } = useDemoStore();
  const [f, setF] = useState(none);
  const list = templates.filter((x) => (!f.price || x.plan === f.price) && (!f.style || x.style === f.style) && (!f.category || x.category === f.category) && (!f.language || x.languages.includes(f.language as "km")) && (!f.fav || favourites.includes(x.slug)));
  const sel = (key: "price" | "style" | "category" | "language", label: string, options: [string, string][]) => <Field label={label}><Select value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}><option value="">{t.common.all}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>;
  return <>
    <div className="grid grid-cols-2 gap-3 border-y border-gold/50 py-5 lg:grid-cols-[repeat(4,1fr)_auto]">
      {sel("price", t.gallery.price, plans.map((p) => [p.id, priceLabel(p.price_usd, t.common.free)]))}
      {sel("style", t.gallery.style, Object.entries(t.styles))}
      {sel("category", t.gallery.category, Object.entries(t.categories))}
      {sel("language", t.gallery.language, [["km", t.langs.km], ["en", t.langs.en]])}
      <label className="col-span-2 flex min-h-11 items-center gap-2 self-end lg:col-span-1"><input type="checkbox" className="size-5 accent-wine" checked={f.fav} onChange={(e) => setF({ ...f, fav: e.target.checked })} />{t.gallery.favourites}</label>
    </div>
    <p className="my-5 text-muted" aria-live="polite">{list.length} {t.gallery.count}</p>
    {list.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-7 lg:grid-cols-4">{list.map((x) => <TemplateCard key={x.slug} template={x} wedding={{ ...demoWedding, language: x.languages.includes(locale) ? "both" : x.languages[0] }} price={priceOf(plans, x.plan)} />)}</div>
      : <div className="border border-dashed border-gold p-12 text-center"><p>{t.gallery.none}</p><Button variant="outline" className="mt-4" onClick={() => setF(none)}>{t.gallery.clear}</Button></div>}
  </>;
}
