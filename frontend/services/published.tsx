import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublishedInvitation, type Invitee } from "@/features/invitation/published";
import { getI18n } from "@/i18n/server";
import { formatDate } from "@/lib/dates";
import type { Wish } from "@/lib/api";
import type { Wedding } from "@/types";
import { getTemplates } from "./catalog";
const SAFE = /^[A-Za-z0-9_-]{1,220}$/;
async function get<T>(path: string): Promise<T | null> {
  const base = process.env.API_URL;
  if (!base) return null;
  const r = await fetch(`${base}/api/v1${path}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`invitation ${r.status}`);
  return r.json();
}
type Page = { wedding: Wedding; replies: boolean; wishes: Wish[] };
const load = (slug: string) => (SAFE.test(slug) ? get<Page>(`/public/${slug}`) : Promise.resolve(null));
/** Link preview for chat apps. Never mentions the individual guest, and search engines are told to stay out. */
export async function publishedMetadata(slug: string): Promise<Metadata> {
  const page = await load(slug).catch(() => null);
  if (!page) return { robots: { index: false } };
  const { locale, t } = await getI18n(); const w = page.wedding;
  const title = locale === "km" ? `${w.brideNameKm || w.brideName} ${t.inv.and} ${w.groomNameKm || w.groomName}` : `${w.brideName || w.brideNameKm} & ${w.groomName || w.groomNameKm}`;
  const description = [t.inv.invite, formatDate(w.events[0]?.date ?? "", locale)].filter(Boolean).join(" · ");
  const photo = (w.photos.find((p) => p.role === "couple") ?? w.photos[0])?.src;
  return { title, description, robots: { index: false, follow: false }, openGraph: { type: "website", title, description, url: `/i/${slug}`, images: photo ? [{ url: photo, alt: title }] : undefined } };
}
export async function Published({ slug, token }: { slug: string; token?: string }) {
  const page = await load(slug);
  if (!page || (token && !SAFE.test(token))) notFound();
  const invitee = token ? await get<Invitee>(`/public/${slug}/guests/${token}`) : undefined;
  if (token && !invitee) notFound();
  const template = (await getTemplates()).find((x) => x.slug === page.wedding.templateSlug);
  if (!template) notFound();
  return <PublishedInvitation slug={slug} token={token} wedding={page.wedding} template={template} replies={page.replies} wishes={page.wishes} invitee={invitee ?? undefined} />;
}
