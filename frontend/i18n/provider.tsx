"use client";
import { createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import { dictionaries, LOCALE_COOKIE } from "./index";
import type { Locale } from "@/types";
const Ctx = createContext<Locale>("en");
export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) { return <Ctx.Provider value={locale}>{children}</Ctx.Provider>; }
export function useI18n() {
  const locale = useContext(Ctx);
  const router = useRouter();
  const setLocale = (l: Locale) => { document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) { url.searchParams.set("lang", l); router.replace(url.pathname + url.search, { scroll: false }); }
    router.refresh(); };
  return { locale, t: dictionaries[locale], setLocale };
}
