import type { Metadata, Viewport } from "next";
import { WakeBackend } from "@/components/site/wake-backend";
import "@fontsource-variable/figtree";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/moul/400.css";
import "@fontsource/noto-sans-khmer/400.css";
import "@fontsource/noto-sans-khmer/600.css";
import "@fontsource/noto-serif-khmer/400.css";
import "@fontsource/noto-serif-khmer/700.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/cinzel/500.css";
import "@fontsource/great-vibes/400.css";
import "@fontsource/koulen/400.css";
import "@fontsource/bokor/400.css";
import "@fontsource/battambang/400.css";
import "./globals.css";
import { LocaleProvider } from "@/i18n/provider";
import { getI18n } from "@/i18n/server";
import { siteUrl } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { metadataBase: new URL(siteUrl()), title: { default: `${t.brand} · ${t.home.seoTitle}`, template: `%s · ${t.brand}` }, description: t.home.subtitle,
    openGraph: { type: "website", siteName: "WedKhmer", title: `${t.brand} · ${t.home.seoTitle}`, description: t.home.subtitle, images: [{ url: "/og/wedkhmer.jpg", width: 1200, height: 630 }] }, twitter: { card: "summary_large_image" },
    verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined };
}
export const viewport: Viewport = { themeColor: "#4A1F2D" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale } = await getI18n();
  return <html lang={locale}><body><WakeBackend /><LocaleProvider locale={locale}>{children}</LocaleProvider></body></html>;
}
