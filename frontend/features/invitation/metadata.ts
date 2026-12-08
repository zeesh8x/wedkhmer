import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { formatDate } from "@/lib/dates";
import { demoWedding as w } from "@/mocks/wedding";
/** Link-preview data. Deliberately contains nothing about the individual guest. */
export async function invitationMetadata(path: string): Promise<Metadata> {
  const { locale, t } = await getI18n();
  const title = locale === "km" ? `${w.brideNameKm} ${t.inv.and} ${w.groomNameKm}` : `${w.brideName} & ${w.groomName}`;
  const description = `${t.inv.invite} · ${formatDate(w.events[0].date, locale)}`;
  return { title, description, robots: { index: false }, openGraph: { type: "website", title, description, url: path, images: [{ url: "/og/sokha-dara.jpg", width: 1200, height: 630, alt: title }] }, twitter: { card: "summary_large_image" } };
}
