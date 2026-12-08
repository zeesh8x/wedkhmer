"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { Button } from "@/components/ui/button";
import { Brand } from "./brand";
import { LanguageSwitch } from "./language-switch";
export function Nav() {
  const { t } = useI18n();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const links = [["/templates", t.nav.templates], ["/pricing", t.nav.pricing], ["/#how", t.nav.how], ["/dashboard", t.nav.dashboard]];
  return <header className="sticky top-0 z-30 border-b border-line bg-ivory/95 backdrop-blur">
    <div className="wrap flex h-18 items-center justify-between gap-3"><Brand />
      <nav className="hidden items-center gap-7 text-[15px] lg:flex">{links.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className="py-2 hover:text-wine aria-[current=page]:border-b aria-[current=page]:border-gold">{l}</Link>)}</nav>
      <div className="flex items-center gap-2"><LanguageSwitch />
        <Link href="/login" className="hidden px-2 text-[15px] lg:block">{t.nav.login}</Link>
        <Button asChild size="sm" className="hidden sm:inline-flex"><Link href="/create">{t.nav.create}</Link></Button>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t.nav.menu} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</Button>
      </div>
    </div>
    {open && <nav className="wrap flex flex-col border-t border-line py-3 lg:hidden">{[...links, ["/login", t.nav.login], ["/create", t.nav.create]].map(([h, l]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="py-3">{l}</Link>)}</nav>}
  </header>;
}
