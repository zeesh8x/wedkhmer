import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";
export default async function NotFound() { const { t } = await getI18n(); return <main className="grid min-h-dvh place-content-center p-8 text-center"><h1 className="h2">{t.notFound.title}</h1><Button asChild className="mx-auto mt-6"><Link href="/">{t.notFound.home}</Link></Button></main>; }
