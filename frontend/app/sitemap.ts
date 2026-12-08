import type { MetadataRoute } from "next";
import { publicPages, siteUrl } from "@/lib/seo";
import { getTemplates } from "@/services/catalog";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const paths = [...publicPages, ...(await getTemplates()).map((t) => `/templates/${t.slug}`)];
  return paths.flatMap((p) => (["km", "en"] as const).map((l) => ({ url: `${base}${p}?lang=${l}`, alternates: { languages: { km: `${base}${p}?lang=km`, en: `${base}${p}?lang=en` } } })));
}
