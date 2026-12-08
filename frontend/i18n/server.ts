import { cookies, headers } from "next/headers";
import { dictionaries, LOCALE_COOKIE, toLocale } from "./index";
export async function getI18n() {
  const locale = toLocale((await headers()).get("x-wk-lang") ?? (await cookies()).get(LOCALE_COOKIE)?.value);
  return { locale, t: dictionaries[locale] };
}
