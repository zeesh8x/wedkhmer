"use client";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";
export function LanguageSwitch({ light }: { light?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  return <div role="group" aria-label={t.nav.language} className={cn("flex rounded-[3px] border border-gold/60 p-0.5 text-sm", light && "text-ivory")}>
    {(["km", "en"] as const).map((l) => <button key={l} lang={l} aria-pressed={locale === l} onClick={() => setLocale(l)} className={cn("min-h-8 px-2.5", locale === l && "bg-gold text-wine-dark")}>{l === "km" ? "ខ្មែរ" : "EN"}</button>)}
  </div>;
}
