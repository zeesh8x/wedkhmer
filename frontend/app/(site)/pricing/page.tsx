import type { Metadata } from "next";
import { PricingTable } from "@/features/home/pricing-table";
import { getI18n } from "@/i18n/server";
import { getPlans } from "@/services/catalog";
import { alternates } from "@/lib/seo";
export async function generateMetadata(): Promise<Metadata> { const { t, locale } = await getI18n(); return { title: t.nav.pricing, description: t.pricing.sub, alternates: alternates("/pricing", locale) }; }
export default async function Page() {
  const [{ t }, plans] = await Promise.all([getI18n(), getPlans()]);
  return <div className="wrap py-14 md:py-24"><h1 className="h1">{t.pricing.title}</h1><p className="mb-12 mt-4 text-lg text-muted">{t.pricing.sub}</p><PricingTable plans={plans} /><p className="mt-5 text-muted">{t.pricing.note}</p></div>;
}
