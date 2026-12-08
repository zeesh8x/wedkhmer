import type { Metadata } from "next";
import { Studio } from "@/features/studio/studio";
import { getI18n } from "@/i18n/server";
import { getPlans, getTemplates } from "@/services/catalog";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t.studio.title }; }
export default async function Page() { const [templates, plans] = await Promise.all([getTemplates(), getPlans()]); return <Studio templates={templates} plans={plans} />; }
