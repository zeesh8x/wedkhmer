import type { Colors, Design, InvitationLanguage, Locale, Template, Wedding, WeddingType } from "@/types";
import { khmerFonts, latinFonts } from "@/lib/studio";
import type { Dict } from "@/i18n";
export const allowedLocales = (l: InvitationLanguage): Locale[] => (l === "both" ? ["km", "en"] : [l]);
export const pick = (l: Locale, en?: string, km?: string) => (l === "km" ? km || en || "" : en || km || "");
export function names(w: Wedding, l: Locale) {
  const bride = pick(l, w.brideName, w.brideNameKm) || (l === "km" ? "កូនក្រមុំ" : "Bride");
  const groom = pick(l, w.groomName, w.groomNameKm) || (l === "km" ? "កូនកំលោះ" : "Groom");
  return { bride, groom };
}
export const inviteLine = (t: Dict, type: WeddingType) => ({ wedding: t.inv.invite, engagement: t.inv.engagementInvite, reception: t.inv.receptionInvite, other: t.inv.celebrateInvite })[type];
export const mainDate = (w: Wedding) => w.events.map((e) => e.date).filter(Boolean).sort()[0] ?? "";
export const coverPhoto = (w: Wedding, t: Template) => (w.photos.find((p) => p.role === "couple") ?? w.photos.find((p) => p.role === "prewedding"))?.src ?? `/samples/${t.config.samplePhoto}.jpg`;
export function isDark(hex: string) { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 128; }
export function themeVars(t: Template, override?: Partial<Colors>, design?: Design) {
  const c = { ...t.config.colors, ...override };
  return { "--i-bg": c.bg, "--i-surface": c.surface, "--i-ink": c.ink, "--i-primary": c.primary, "--i-accent": c.accent,
    ...(design?.fontLatin && { "--font-display": latinFonts[design.fontLatin] }),
    ...(design?.fontKhmer && { "--font-moul": khmerFonts[design.fontKhmer] }) } as React.CSSProperties;
}
/** The template as this couple customised it. */
export function withDesign(t: Template, w: Wedding): Template {
  const d = w.design;
  if (!d) return t;
  return { ...t, config: { ...t.config, layout: d.layout ?? t.config.layout, events: d.events ?? t.config.events, ornament: d.ornament ?? t.config.ornament, khmerNames: d.fontKhmer ? "moul" : t.config.khmerNames } };
}
/** Maps a designer suggestion onto a template without breaking text contrast. */
export function suggestionColors(t: Template, primary: string, secondary: string): Partial<Colors> {
  if (isDark(t.config.colors.bg)) return isDark(primary) ? { bg: primary, surface: `color-mix(in srgb, ${primary} 88%, white)`, accent: secondary } : { accent: secondary };
  return isDark(primary) ? { primary, accent: secondary } : { accent: secondary };
}
