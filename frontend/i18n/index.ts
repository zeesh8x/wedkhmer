import { en, type Dict } from "./en";
import { km } from "./km";
import type { Locale } from "@/types";
export const dictionaries: Record<Locale, Dict> = { en, km };
export const LOCALE_COOKIE = "wk_lang";
export const toLocale = (v: string | undefined): Locale => (v === "km" ? "km" : "en");
export type { Dict };
