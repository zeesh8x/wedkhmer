/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PricingTable } from "@/features/home/pricing-table";
import { Cover } from "@/features/invitation/cover";
import { Divider } from "@/features/invitation/ornaments";
import { TemplateCard } from "@/features/templates/template-card";
import { getI18n } from "@/i18n/server";
import { alternates, siteUrl } from "@/lib/seo";
import { demoWedding } from "@/mocks/wedding";
import { getPlans, getTemplates, priceOf } from "@/services/catalog";

export async function generateMetadata() { return { alternates: alternates("/", (await getI18n()).locale) }; }

export default async function Home() {
  const [{ t, locale }, templates, plans] = await Promise.all([getI18n(), getTemplates(), getPlans()]);
  const h = t.home;
  const find = (s: string) => templates.find((x) => x.slug === s) ?? templates[0];
  const featured = ["kbach-heritage", "lotus-bloom", "sovereign-seal", "ivory-arch"].map(find);
  const ld = { "@context": "https://schema.org", "@type": "Service", name: "WedKhmer", serviceType: "Digital wedding invitations", description: h.subtitle, url: siteUrl(), areaServed: "KH", availableLanguage: ["km", "en"], offers: plans.filter((p) => p.price_usd > 0).map((p) => ({ "@type": "Offer", name: p.name[locale], price: p.price_usd, priceCurrency: "USD" })) };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    <section className="overflow-hidden border-b border-line"><div className="wrap grid items-center gap-12 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-20">
      <div><h1 className="h1">{h.title}</h1><p className="mt-6 max-w-lg text-lg text-muted">{h.subtitle}</p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row"><Button asChild size="lg"><Link href="/create">{h.cta}</Link></Button><Button asChild size="lg" variant="outline"><Link href="/templates">{h.cta2}</Link></Button></div>
        <p className="mt-6"><Button asChild variant="link"><Link href="/i/sokha-dara/7f3ka9d2m4qx8rvt">{h.openSample}</Link></Button></p></div>
      <figure className="relative mx-auto w-full max-w-xl pb-6">
        <div className="ml-auto w-[80%] rounded-t-full border border-gold p-2.5"><img src="/samples/hero.jpg" alt={h.heroAlt} className="aspect-[4/5.2] w-full rounded-t-full object-cover" fetchPriority="high" /></div>
        <Link href="/templates/royal-khmer" aria-label={h.openSample} className="absolute bottom-0 left-0 w-[47%] -rotate-3 border border-gold bg-white p-1.5 shadow-2xl transition-transform hover:rotate-0"><div aria-hidden><Cover wedding={demoWedding} template={find("royal-khmer")} lang="km" /></div></Link>
        <figcaption className="ml-auto mt-3 w-1/2 pt-2 text-right text-sm text-muted">{h.heroCaption}</figcaption>
      </figure>
    </div></section>

    <section className="wrap py-20 md:py-28"><div className="mb-12 flex flex-wrap items-end justify-between gap-5"><div className="max-w-2xl"><h2 className="h2">{h.featured}</h2><p className="mt-3 text-muted">{h.featuredSub}</p></div><Button asChild variant="link"><Link href="/templates">{h.seeAll}</Link></Button></div>
      <div className="grid grid-cols-2 gap-4 md:gap-7 lg:grid-cols-4">{featured.map((x, i) => <div key={x.slug} className={i % 2 ? "lg:mt-12" : ""}><TemplateCard template={x} wedding={demoWedding} price={priceOf(plans, x.plan)} /></div>)}</div></section>

    <section id="how" className="scroll-mt-20 bg-cream py-20 md:py-28"><div className="wrap"><h2 className="h2 max-w-2xl">{h.how}</h2>
      <ol className="mt-14 grid gap-10 md:grid-cols-4 md:gap-0">{h.steps.map(([title, body], i) => <li key={title} className="relative border-l border-gold pl-6 md:border-l-0 md:border-t md:pl-0 md:pr-8 md:pt-8"><span className="absolute -left-4 top-0 grid size-8 rotate-45 place-items-center border border-gold bg-cream md:-top-4 md:left-0"><span className="-rotate-45 text-sm font-semibold text-wine">{i + 1}</span></span><h3 className="h3">{title}</h3><p className="mt-2 text-muted">{body}</p></li>)}</ol></div></section>

    <section className="wrap grid items-center gap-12 py-20 md:grid-cols-2 md:py-28">
      <div><h2 className="h2">{h.blessings}</h2><p className="mt-5 text-lg text-muted">{h.blessingsBody}</p><p className="mt-5 border-l-2 border-warning pl-4">{h.blessingsNote}</p></div>
      <div className="mx-auto w-full max-w-xs border border-gold bg-white p-8 text-center shadow-xl"><p className="h3 text-wine">{t.inv.blessing}</p><Divider kind="kbach" className="mx-auto my-3 w-40 text-gold" /><img src="/samples/sample-qr.svg" alt="KHQR" className="mx-auto w-48" /><p className="mt-3 font-semibold">{demoWedding.qr!.recipient}</p><p className="text-sm text-muted">{t.inv.sampleQr}</p></div>
    </section>

    <section className="bg-wine-dark py-20 text-ivory md:py-28"><div className="wrap grid items-center gap-12 md:grid-cols-2">
      <ul className="order-2 space-y-4 md:order-1">{[["សូមគោរពអញ្ជើញ គ្រួសារ ចាន់", h.seats, h.confirmed], ["Dear Anna Taylor", t.dash.individual, t.dash.declinedS], ["ជូនចំពោះ ស្រីនាង", t.dash.individual, t.dash.accepted]].map(([a, b, c], i) => <li key={a} className="border border-gold/50 bg-wine p-5" style={{ marginLeft: `${i * 1.5}rem` }}><p className="font-khmer-serif text-lg text-gold-soft">{i === 0 ? h.greeting : a}</p><p className="mt-1 flex flex-wrap justify-between gap-2 text-sm text-ivory/80"><span>{b}</span><span>{c}</span></p></li>)}</ul>
      <div className="order-1 md:order-2"><h2 className="h2 text-gold-soft">{h.guests}</h2><p className="mt-5 text-lg text-ivory/80">{h.guestsBody}</p><Button asChild variant="gold" className="mt-7"><Link href="/dashboard/guests">{t.nav.dashboard}</Link></Button></div>
    </div></section>

    <section className="wrap grid items-center gap-12 py-20 md:grid-cols-[1fr_1fr] md:py-28">
      <div><h2 className="h2">{h.ai}</h2><p className="mt-5 text-lg text-muted">{h.aiBody}</p><Button asChild className="mt-7"><Link href="/dashboard/ai-designer">{h.aiTry}</Link></Button><p className="mt-4 text-sm text-muted">{h.aiNote}</p></div>
      <div className="border border-line bg-white p-6 sm:p-8"><p className="ml-auto max-w-sm bg-cream p-4">{h.aiPrompt}</p><div className="mt-6 grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-5"><div aria-hidden><Cover wedding={demoWedding} template={find("royal-khmer")} lang={locale} /></div><div><p className="h3 text-wine">{find("royal-khmer").name[locale]}</p><div className="my-3 flex flex-wrap gap-2">{["#4A1F2D", "#6E1F28", "#C8A66A", "#E7D5AF"].map((c) => <span key={c} className="size-8 rounded-full border border-line" style={{ background: c }} />)}</div><p className="text-sm text-muted">{t.dash.anims.gates}</p></div></div></div>
    </section>

    <section className="bg-cream py-20 md:py-28"><div className="wrap"><h2 className="h2 mb-12">{h.pricing}</h2><PricingTable plans={plans} /></div></section>

    <section className="wrap grid gap-10 border-t border-line py-20 md:grid-cols-[1fr_1.4fr] md:py-28"><h2 className="h2">{h.faq}</h2>
      <div className="divide-y divide-line border-y border-line">{h.faqs.map(([q, a]) => <details key={q} className="group"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold">{q}<Plus className="size-5 shrink-0 text-gold transition-transform group-open:rotate-45" /></summary><p className="pb-5 text-muted">{a}</p></details>)}</div></section>

    <section className="bg-wine py-20 text-center text-ivory"><div className="wrap"><Divider kind="kbach" className="mx-auto w-56 text-gold" /><h2 className="h2 mt-5 text-gold-soft">{h.finalTitle}</h2><Button asChild size="lg" variant="gold" className="mt-8"><Link href="/create">{h.cta}</Link></Button></div></section>
  </>;
}
