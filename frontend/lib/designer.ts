import { z } from "zod";
import type { Template } from "@/types";
export const suggestionSchema = z.object({
  recommended_template: z.string().min(1),
  primary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  style: z.string(),
  animation: z.enum(["gates", "fade", "petals", "seal", "envelope"]),
  photo_layout: z.string(),
  suggested_message: z.object({ en: z.string().max(600), km: z.string().max(600) }),
}).strict();
export type Suggestion = z.infer<typeof suggestionSchema>;

const has = (s: string, words: string[]) => words.some((w) => s.includes(w));
/** Built-in keyword matcher used while no AI provider is configured. It is not a language model. */
export function ruleBasedSuggestion(prompt: string, templates: Template[]): Suggestion {
  const p = prompt.toLowerCase();
  const want = {
    traditional: has(p, ["traditional", "khmer", "cambodian", "kbach", "បុរាណ", "ខ្មែរ", "ក្បាច់"]),
    royal: has(p, ["royal", "luxur", "gold", "grand", "មាស", "ប្រណីត", "រាជ"]),
    floral: has(p, ["floral", "flower", "garden", "romantic", "lotus", "ផ្កា"]),
    minimal: has(p, ["minimal", "simple", "clean", "សាមញ្ញ"]),
    modern: has(p, ["modern", "elegant", "editorial", "ទំនើប"]),
    engagement: has(p, ["engagement", "ភ្ជាប់ពាក្យ"]),
    reception: has(p, ["reception", "evening", "party", "ជប់លៀង"]),
  };
  const score = (t: Template) =>
    (want.engagement && t.category === "engagement" ? 6 : 0) + (want.reception && t.category === "reception" ? 6 : 0) +
    (want.traditional && t.category === "traditional" ? 4 : 0) + (want.royal && (t.style === "luxury" || t.category === "royal") ? 2 : 0) +
    (want.floral && t.category === "floral" ? 5 : 0) + (want.minimal && t.category === "minimalist" ? 5 : 0) + (want.modern && t.category === "modern" ? 4 : 0) +
    (t.slug === "royal-khmer" ? 0.5 : 0);
  const best = [...templates].sort((a, b) => score(b) - score(a))[0];
  const red = has(p, ["red", "burgundy", "ក្រហម"]), green = has(p, ["green", "emerald", "បៃតង"]), pink = has(p, ["pink", "blush", "ផ្កាឈូក"]), blue = has(p, ["blue", "navy", "ខៀវ"]);
  return suggestionSchema.parse({
    recommended_template: best.slug,
    primary_color: red ? "#6E1F28" : green ? "#12423A" : pink ? "#8E3B55" : blue ? "#1D2A4A" : best.config.colors.bg,
    secondary_color: has(p, ["gold", "មាស"]) ? "#C8A66A" : best.config.colors.accent,
    style: best.style === "luxury" && want.traditional ? "traditional-luxury" : best.style,
    animation: has(p, ["opening", "door", "gate", "ទ្វារ"]) ? "gates" : has(p, ["petal"]) ? "petals" : best.config.animation,
    photo_layout: best.config.layout,
    suggested_message: {
      en: "With joyful hearts, our families invite you to witness our union and share in the blessings of our wedding day.",
      km: "ដោយក្ដីសោមនស្សរីករាយ គ្រួសារយើងខ្ញុំសូមគោរពអញ្ជើញលោកអ្នក ចូលរួមជាកិត្តិយស និងប្រសិទ្ធពរជ័យក្នុងពិធីមង្គលការរបស់យើង។",
    },
  });
}
