import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard", "/admin", "/create", "/checkout", "/i/", "/p/", "/reset-password"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
