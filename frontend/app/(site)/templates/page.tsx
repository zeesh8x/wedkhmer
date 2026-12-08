import type { Metadata } from "next";
import { Gallery } from "@/features/templates/gallery";
import { getI18n } from "@/i18n/server";
import { getPlans, getTemplates } from "@/services/catalog";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t.nav.templates }; }
export default async function Page() {
  const [{ t }, templates, plans] = await Promise.all([getI18n(), getTemplates(), getPlans()]);
  return <div className="wrap py-12 md:py-20"><h1 className="h1 max-w-3xl">{t.gallery.title}</h1><p className="mb-10 mt-4 max-w-xl text-lg text-muted">{t.gallery.sub}</p><Gallery templates={templates} plans={plans} /></div>;
}
