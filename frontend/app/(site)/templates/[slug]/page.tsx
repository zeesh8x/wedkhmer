import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TemplatePreview } from "@/features/templates/preview";
import { getI18n } from "@/i18n/server";
import { getPlans, getTemplates } from "@/services/catalog";
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const [{ slug }, { locale }, all] = await Promise.all([params, getI18n(), getTemplates()]);
  const x = all.find((y) => y.slug === slug);
  return x ? { title: x.name[locale], description: x.description[locale] } : {};
}
export default async function Page({ params }: P) {
  const [{ slug }, templates, plans] = await Promise.all([params, getTemplates(), getPlans()]);
  const template = templates.find((x) => x.slug === slug);
  const plan = plans.find((p) => p.id === template?.plan);
  if (!template || !plan) notFound();
  return <TemplatePreview template={template} plan={plan} />;
}
