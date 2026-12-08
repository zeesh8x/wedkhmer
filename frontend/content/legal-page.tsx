import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { alternates } from "@/lib/seo";
import { legal, type Doc } from "./legal";
export async function legalMetadata(doc: Doc): Promise<Metadata> { const { locale } = await getI18n(); return { title: legal[doc][locale].title, alternates: alternates(`/${doc}`, locale) }; }
export async function LegalPage({ doc }: { doc: Doc }) {
  const { locale, t } = await getI18n(); const x = legal[doc][locale];
  return <article className="wrap max-w-3xl py-14 md:py-20"><h1 className="h1">{x.title}</h1>{x.sections.map(([h, body]) => <section key={h} className="mt-8"><h2 className="h3">{h}</h2><p className="mt-2 text-muted">{body}</p></section>)}<p className="mt-10"><Link className="underline" href="/contact">{t.footer.contact}</Link></p></article>;
}
