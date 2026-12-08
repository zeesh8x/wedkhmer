import type { Metadata } from "next";
import { Suspense } from "react";
import { Wizard } from "@/features/wizard/wizard";
import { getI18n } from "@/i18n/server";
import { getPlans, getTemplates } from "@/services/catalog";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t.wizard.title }; }
export default async function Page() { const [templates, plans] = await Promise.all([getTemplates(), getPlans()]); return <Suspense><Wizard templates={templates} plans={plans} /></Suspense>; }
