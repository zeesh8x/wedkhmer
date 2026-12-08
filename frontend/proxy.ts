/** "?lang=km" gives every public page a Khmer address that search engines and chat apps can link to. */
import { NextResponse, type NextRequest } from "next/server";
export function proxy(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.delete("x-wk-lang"); headers.delete("x-wk-path");
  const lang = req.nextUrl.searchParams.get("lang");
  headers.set("x-wk-path", req.nextUrl.pathname);
  if (lang !== "km" && lang !== "en") return NextResponse.next({ request: { headers } });
  headers.set("x-wk-lang", lang);
  const res = NextResponse.next({ request: { headers } });
  res.cookies.set("wk_lang", lang, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return res;
}
export const config = { matcher: ["/((?!_next|api|samples|music|og|favicon).*)"] };
