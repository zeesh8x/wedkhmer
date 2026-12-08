export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const publicPages = ["/", "/templates", "/pricing", "/contact", "/terms", "/privacy", "/refunds"];
/** Canonical address plus its Khmer and English versions. */
export const alternates = (path: string, locale: string) => ({ canonical: `${path}?lang=${locale}`, languages: { km: `${path}?lang=km`, en: `${path}?lang=en`, "x-default": path } });
