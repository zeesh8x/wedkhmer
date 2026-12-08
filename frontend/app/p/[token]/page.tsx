import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Invitation } from "@/features/invitation/invitation";
import { getI18n } from "@/i18n/server";
import { getTemplates } from "@/services/catalog";
import type { Wedding } from "@/types";
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };
async function load(token: string): Promise<Wedding | null> {
  const base = process.env.API_URL;
  if (!base || !/^[\w-]{20,100}$/.test(token)) return null;
  const r = await fetch(`${base}/api/v1/preview/${token}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`preview ${r.status}`);
  return (await r.json()).wedding;
}
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { t, locale } = await getI18n();
  const wedding = await load((await params).token);
  const template = wedding && (await getTemplates()).find((x) => x.slug === wedding.templateSlug);
  if (!wedding || !template) return <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-8 text-center"><h1 className="h2">{t.cloud.previewMissing}</h1><Button asChild variant="outline"><Link href="/">{t.notFound.home}</Link></Button></main>;
  return <main><p className="bg-[#FBF1DC] px-4 py-2 text-center text-sm text-ink" data-testid="preview-banner">{t.cloud.previewBanner}</p><Invitation wedding={wedding} template={template} initialLang={locale} opening /></main>;
}
