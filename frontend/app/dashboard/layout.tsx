import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Shell } from "@/features/dashboard/shell";
import { getI18n } from "@/i18n/server";
import { getSession } from "@/services/session";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t.nav.dashboard, robots: { index: false } }; }
export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session.mode === "out") redirect("/login?next=/dashboard");
  if (session.mode === "down") { const { t } = await getI18n(); return <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-8 text-center"><h1 className="h2">{t.error.title}</h1><p>{t.cloud.offline}</p><a className="underline" href="/dashboard">{t.error.retry}</a></main>; }
  return <Shell signedIn={session.mode === "in"} admin={session.mode === "in" && session.user.role === "admin"}>{children}</Shell>;
}
