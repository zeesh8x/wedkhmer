"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, Gift, Heart, LayoutGrid, PenLine, Settings, Sparkles, Users, Wallet } from "lucide-react";
import { Brand } from "@/components/site/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";
export function Shell({ children, signedIn = false, admin = false }: { children: React.ReactNode; signedIn?: boolean; admin?: boolean }) {
  const { t } = useI18n(); const n = t.dash.nav; const path = usePathname();
  const items = [["", n.overview, LayoutGrid], ["/wedding", n.wedding, Heart], ["/create", n.edit, PenLine], ["/guests", n.guests, Users], ["/events", n.events, CalendarDays], ["/blessings", n.blessings, Gift], ["/ai-designer", n.ai, Sparkles], ["/analytics", n.analytics, BarChart3], ["/settings", n.settings, Settings], ["/admin", t.admin.title, Wallet]] as const;
  return <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_1fr]">
    <aside className="bg-wine-dark text-ivory lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto">
      <div className="flex items-center justify-between gap-2 px-5 py-4"><Brand light /><div className="lg:hidden"><LanguageSwitch light /></div></div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:mt-4 lg:flex-col">{items.filter(([p]) => (p !== "/analytics" || !signedIn) && (p !== "/admin" || admin)).map(([p, label, I]) => { const href = p === "/create" || p === "/admin" ? p : `/dashboard${p}`; const on = p === "" ? path === href : path.startsWith(href); return <Link key={p} href={href} aria-current={on ? "page" : undefined} className={cn("flex min-h-11 shrink-0 items-center gap-3 border-b-2 border-transparent px-3 whitespace-nowrap text-ivory/75 hover:text-ivory lg:border-b-0 lg:border-l-2", on && "!border-gold bg-white/5 !text-gold-soft")}><I className="size-4 text-gold" />{label}</Link>; })}</nav>
      <div className="hidden px-5 py-6 lg:block"><LanguageSwitch light /></div>
    </aside>
    <div className="min-w-0"><p className="border-b border-warning/40 bg-[#FBF1DC] px-5 py-2.5 text-sm lg:px-9">{signedIn ? t.cloud.banner : t.dash.banner}</p><main className="mx-auto max-w-6xl px-5 py-8 lg:px-9">{children}</main></div>
  </div>;
}
export const PageHead = ({ title, children }: { title: string; children?: React.ReactNode }) => <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><h1 className="h2">{title}</h1>{children}</div>;
export function Stats({ items }: { items: { label: string; value: React.ReactNode; note?: string }[] }) {
  return <dl className="grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-3">{items.map((i) => <div key={i.label} className="bg-white p-4 sm:p-5"><dt className="text-sm text-muted">{i.label}</dt><dd className="mt-1 font-display text-3xl text-wine sm:text-4xl">{i.value}</dd>{i.note && <p className="text-sm text-muted">{i.note}</p>}</div>)}</dl>;
}
