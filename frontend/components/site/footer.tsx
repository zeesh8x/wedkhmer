import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Brand } from "./brand";
export async function Footer() {
  const { t } = await getI18n();
  const col = (title: string, links: string[][]) => <div><p className="mb-3 font-semibold text-gold-soft">{title}</p><ul className="space-y-1">{links.map(([h, l]) => <li key={h}><Link href={h} className="inline-block py-1 hover:text-gold">{l}</Link></li>)}</ul></div>;
  return <footer className="bg-wine-dark text-ivory/85"><div className="wrap grid gap-10 py-14 md:grid-cols-[2fr_1fr_1fr_1fr]">
    <div><Brand light /><p className="mt-4 max-w-sm">{t.footer.about}</p></div>
    {col(t.footer.product, [["/templates", t.nav.templates], ["/pricing", t.nav.pricing], ["/create", t.nav.create]])}
    {col(t.footer.account, [["/login", t.nav.login], ["/register", t.footer.register], ["/dashboard", t.nav.dashboard]])}
    {col(t.footer.help, [["/contact", t.footer.contact], ["/terms", t.footer.terms], ["/privacy", t.footer.privacy], ["/refunds", t.pay.refunds]])}
  </div><div className="border-t border-gold/25"><p className="wrap py-5 text-sm">© 2026 WedKhmer. {t.footer.rights}</p></div></footer>;
}
