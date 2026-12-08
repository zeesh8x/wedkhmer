import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";
import { alternates } from "@/lib/seo";
export async function generateMetadata(): Promise<Metadata> { const { t, locale } = await getI18n(); return { title: t.footer.contact, alternates: alternates("/contact", locale) }; }
export default async function Page() {
  const { t } = await getI18n();
  const telegram = (process.env.CONTACT_TELEGRAM ?? "").replace(/^@/, ""), email = process.env.CONTACT_EMAIL ?? "", name = process.env.BUSINESS_NAME ?? "WedKhmer", address = process.env.BUSINESS_ADDRESS ?? "";
  return <div className="wrap max-w-2xl py-16"><h1 className="h1">{t.footer.contact}</h1><p className="mt-6 font-semibold">{name}</p>{address && <p>{address}</p>}
    <div className="mt-6 flex flex-wrap gap-3">{/^\w{4,32}$/.test(telegram) && <Button asChild><a href={`https://t.me/${telegram}`} target="_blank" rel="noopener noreferrer">Telegram @{telegram}</a></Button>}{email && <Button asChild variant="outline"><a href={`mailto:${email}`}>{email}</a></Button>}</div>
    {!telegram && !email && <p className="mt-6 border-l-2 border-warning bg-white p-4">{t.footer.noContact}</p>}</div>;
}
