import type { Colors, KhmerFont, LatinFont, PlanId, Template, Wedding } from "@/types";
export const latinFonts: Record<LatinFont, string> = { cormorant: '"Cormorant Garamond", "Noto Serif Khmer", serif', playfair: '"Playfair Display", "Noto Serif Khmer", serif', cinzel: '"Cinzel", "Noto Serif Khmer", serif', script: '"Great Vibes", "Noto Serif Khmer", cursive' };
export const khmerFonts: Record<KhmerFont, string> = { moul: '"Moul", serif', koulen: '"Koulen", sans-serif', bokor: '"Bokor", serif', battambang: '"Battambang", serif', serif: '"Noto Serif Khmer", serif' };
export const latinNames: Record<LatinFont, string> = { cormorant: "Cormorant", playfair: "Playfair", cinzel: "Cinzel", script: "Great Vibes" };
export const khmerNames: Record<KhmerFont, string> = { moul: "មូល", koulen: "គូលែន", bokor: "បូកគោ", battambang: "បាត់ដំបង", serif: "ណូតូ" };
const p = (id: string, bg: string, surface: string, ink: string, primary: string, accent: string) => ({ id, colors: { bg, surface, ink, primary, accent } satisfies Colors });
export const palettes = [
  p("burgundy-gold", "#4A1F2D", "#5A2838", "#F7EBD3", "#E7D5AF", "#C8A66A"), p("royal-red", "#7A1620", "#8C222C", "#FFF1D6", "#FFDE9C", "#E0B455"),
  p("emerald", "#0F2A28", "#163735", "#F1E7CE", "#E3CB91", "#C4A15C"), p("sapphire", "#14213D", "#1D2D50", "#F5EBD5", "#E7D5AF", "#C8A66A"),
  p("plum", "#2E1A3A", "#3C254A", "#F4EAF4", "#E9CFA8", "#C69A6D"), p("ivory-wine", "#FAF7F1", "#FFFFFF", "#252020", "#4A1F2D", "#B08A45"),
  p("lotus-pink", "#FBEFEC", "#FFF9F7", "#3F2A2E", "#8E3B55", "#C08A55"), p("jasmine", "#EEF1E7", "#FAFBF6", "#24322A", "#35513F", "#9C7F3F"),
  p("apricot", "#FCF0E1", "#FFFAF3", "#3C2A22", "#98452D", "#BC8F4C"), p("sky-silver", "#EDF2F6", "#FFFFFF", "#1F2A36", "#27496D", "#8B8F96"),
];
export const musicTracks = [
  { id: "morning-blessing", name: { en: "Morning Blessing", km: "ពរជ័យពេលព្រឹក" } },
  { id: "lotus-pond", name: { en: "Lotus Pond", km: "ស្រះផ្កាឈូក" } },
  { id: "golden-evening", name: { en: "Golden Evening", km: "ល្ងាចមាស" } },
];
const channel = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255); };
export function contrast(a: string, b: string) { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); }
export function mix(a: string, b: string, t: number) { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return "#" + [16, 8, 0].map((s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t).toString(16).padStart(2, "0")).join(""); }
const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
export const readable = (c: Colors) => !isHex(c.bg) || ([c.ink, c.primary].every((f) => !isHex(f) || contrast(f, c.bg) >= 4.5));
export function makeReadable(c: Colors): Colors {
  const target = contrast("#FFF8E8", c.bg) > contrast("#1F1A1A", c.bg) ? "#FFF8E8" : "#1F1A1A";
  return { ...c, ink: contrast(c.ink, c.bg) >= 4.5 ? c.ink : target, primary: contrast(c.primary, c.bg) >= 4.5 ? c.primary : target, surface: mix(c.bg, target === "#FFF8E8" ? "#FFFFFF" : "#FFFFFF", target === "#FFF8E8" ? 0.07 : 0.6) };
}
const rank: PlanId[] = ["starter", "classic", "premium", "royal"];
export const isCustomised = (w: Wedding) => !!w.design || !!w.music;
/** Cheapest plan that can publish this wedding. A preview of what the server decides (services/plans.py); the server has the last word. */
export const requiredPlan = (t: Template, w: Wedding): PlanId => {
  const events = w.events.length > 5 ? "royal" : w.events.length > 3 ? "premium" : "classic";
  return rank[Math.max(rank.indexOf(t.plan), rank.indexOf(events), isCustomised(w) ? rank.indexOf("premium") : 0)];
};

export const MAX_AUDIO = 8 * 1024 * 1024;
export type AudioError = "type" | "size" | "content";
export function checkAudio(f: { type: string; size: number }, head: Uint8Array): AudioError | null {
  if (!["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/mp3"].includes(f.type)) return "type";
  if (f.size > MAX_AUDIO) return "size";
  const txt = String.fromCharCode(...head);
  const mp3 = txt.startsWith("ID3") || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
  return mp3 || txt.slice(4, 8) === "ftyp" ? null : "content";
}
