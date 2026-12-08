import { Footer } from "@/components/site/footer";
import { Nav } from "@/components/site/nav";
import { getI18n } from "@/i18n/server";
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  return <><a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-gold focus:p-3">{t.nav.skip}</a><Nav /><main id="main">{children}</main><Footer /></>;
}
