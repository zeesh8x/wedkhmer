import { describe, expect, it } from "vitest";
import { dictionaries } from "@/i18n";
import { toCsv, whatsappUrl } from "@/lib/csv";
import { formatDate, formatTime, toInstant } from "@/lib/dates";
import { ruleBasedSuggestion, suggestionSchema } from "@/lib/designer";
import { checkFile, sniffImage } from "@/lib/images";
import { summarize, validateRsvp } from "@/lib/rsvp";
import { guestToken, isMapsUrl, slugify } from "@/lib/utils";
import { firstInvalid, validateStep } from "@/features/wizard/validate";
import { demoGuests, demoRsvps, demoWedding } from "@/mocks/wedding";
import { checkAudio, makeReadable, palettes, readable, requiredPlan } from "@/lib/studio";
import { withDesign } from "@/features/invitation/model";
import templates from "@shared/templates.json";
import plans from "@shared/plans.json";
import type { Template } from "@/types";

describe("household attendance limit", () => {
  const g = { maxAttendees: 5 };
  it("accepts up to the allowance", () => { expect(validateRsvp(g, true, 5)).toBeNull(); expect(validateRsvp(g, false, 0)).toBeNull(); });
  it("rejects over, zero and fractional counts", () => { expect(validateRsvp(g, true, 6)).toBe("overLimit"); expect(validateRsvp(g, true, 0)).toBe("countRequired"); expect(validateRsvp(g, true, 1.5)).toBe("countRequired"); });
  it("summarises households", () => expect(summarize(demoGuests, demoRsvps)).toEqual({ invitations: 6, confirmed: 2, declined: 1, pending: 3, expected: 5, invited: 19 }));
});
describe("private links", () => {
  it("makes unguessable, unique tokens", () => { const s = new Set(Array.from({ length: 500 }, guestToken)); expect(s.size).toBe(500); expect([...s][0]).toMatch(/^[0-9a-f]{24}$/); });
  it("keeps names out of demo links", () => demoGuests.forEach((g) => g.name.toLowerCase().split(/\W+/).filter((x) => x.length > 3).forEach((part) => expect(g.token).not.toContain(part))));
  it("keeps Khmer in slugs", () => { expect(slugify("Sokha", "Dara")).toBe("sokha-dara"); expect(slugify("សុខា", "ដារ៉ា")).toBe("សុខា-ដារ៉ា"); });
});
describe("languages", () => {
  const shape = (o: unknown): unknown => Array.isArray(o) ? o.map(shape) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : (expect(String(o).trim()).not.toBe(""), "s");
  it("has matching, complete dictionaries", () => expect(shape(dictionaries.km)).toEqual(shape(dictionaries.en)));
  it("formats dates and times in both", () => {
    expect(formatDate("2027-02-13", "en")).toBe("Saturday, 13 February 2027");
    expect(formatDate("2027-02-13", "km")).toBe("ថ្ងៃសៅរ៍ ទី១៣ ខែកុម្ភៈ ឆ្នាំ២០២៧");
    expect(formatTime("18:00", "en")).toBe("6:00 PM"); expect(formatTime("07:00", "km")).toContain("០៧".slice(1));
    expect(formatDate("2027-02-30", "en")).toBe("");
  });
  it("treats event times as Cambodia time", () => expect(new Date(toInstant("2027-02-13", "07:00")).toISOString()).toBe("2027-02-13T00:00:00.000Z"));
});
describe("uploads, links and exports", () => {
  it("checks type, size and file content", () => {
    expect(checkFile({ type: "image/gif", size: 10 })).toBe("type"); expect(checkFile({ type: "image/png", size: 9e6 })).toBe("size"); expect(checkFile({ type: "image/webp", size: 10 })).toBeNull();
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0]))).toBe("image/jpeg"); expect(sniffImage(new TextEncoder().encode("<script>alert(1)"))).toBeNull();
  });
  it("only accepts Google Maps over https", () => {
    for (const u of ["https://maps.app.goo.gl/abc", "https://www.google.com/maps/place/x", "https://maps.google.com.kh/?q=1"]) expect(isMapsUrl(u), u).toBe(true);
    for (const u of ["javascript:alert(1)", "http://maps.google.com", "https://google.com.evil.io/maps", "https://evilgoogle.com/maps"]) expect(isMapsUrl(u), u).toBe(false);
  });
  it("protects CSV exports", () => { const c = toCsv([["=1+1", "សុខា", 'a,"b"']]); expect(c.startsWith("﻿'=1+1,សុខា,")).toBe(true); expect(c).toContain('"a,""b"""'); });
  it("uses the Cambodian country code", () => expect(whatsappUrl("hi", "012 000 001")).toContain("wa.me/85512000001"));
});
describe("wizard and catalogue", () => {
  it("validates multiple events", () => {
    expect(firstInvalid(demoWedding, 6)).toBeNull();
    const w = { ...demoWedding, events: [demoWedding.events[0], { ...demoWedding.events[1], venue: "", end: "08:00" }] };
    expect(Object.keys(validateStep(1, w))).toEqual(["e2.venue", "e2.end"]);
  });
  it("requires a template", () => expect(validateStep(5, { ...demoWedding, templateSlug: "" }).template).toBe("templateNeeded"));
  it("ships at least ten distinct designs across all categories", () => {
    expect(templates.length).toBeGreaterThanOrEqual(10);
    expect(new Set(templates.map((t) => t.config.layout)).size).toBeGreaterThanOrEqual(10);
    expect(new Set(templates.map((t) => JSON.stringify(t.config))).size).toBe(templates.length);
    expect(new Set(templates.map((t) => t.category)).size).toBe(7);
    templates.forEach((t) => expect(plans.some((p) => p.id === t.plan)).toBe(true));
  });
  it("returns schema-valid designer suggestions", () => {
    const all = templates as unknown as Template[];
    const r = ruleBasedSuggestion("luxurious Cambodian traditional invitation in red and gold with an opening animation", all);
    expect(suggestionSchema.safeParse(r).success).toBe(true); expect(r.recommended_template).toBe("royal-khmer"); expect(r.animation).toBe("gates");
    expect(ruleBasedSuggestion("ផ្កា", all).recommended_template).toBe("lotus-bloom");
    expect(suggestionSchema.safeParse({ ...r, html: "<b>" }).success).toBe(false);
  });
});

describe("design studio and music", () => {
  const all = templates as unknown as Template[];
  const classic = all.find((t) => t.plan === "classic")!, royal = all.find((t) => t.plan === "royal")!;
  const plain = { ...demoWedding, music: undefined, design: undefined };
  it("requires Premium for custom designs or music, never lowering a Royal template", () => {
    expect(requiredPlan(classic, plain)).toBe("classic"); expect(requiredPlan(classic, { ...plain, design: {} })).toBe("premium");
    expect(requiredPlan(classic, demoWedding)).toBe("premium"); expect(requiredPlan(royal, demoWedding)).toBe("royal");
  });
  it("applies choices without changing the template", () => {
    const t = withDesign(classic, { ...plain, design: { layout: "medallion", ornament: "lotus" } });
    expect(t.config.layout).toBe("medallion"); expect(classic.config.layout).not.toBe("medallion");
  });
  it("ships readable colour combinations and can repair unreadable ones", () => {
    palettes.forEach((p) => expect(readable(p.colors), p.id).toBe(true));
    const bad = { ...palettes[0].colors, ink: palettes[0].colors.bg };
    expect(readable(bad)).toBe(false); expect(readable(makeReadable(bad))).toBe(true);
  });
  it("checks uploaded audio", () => {
    const id3 = new TextEncoder().encode("ID3\u0003\u0000\u0000\u0000\u0000");
    expect(checkAudio({ type: "audio/mpeg", size: 100 }, id3)).toBeNull(); expect(checkAudio({ type: "audio/wav", size: 100 }, id3)).toBe("type");
    expect(checkAudio({ type: "audio/mpeg", size: 9e6 }, id3)).toBe("size"); expect(checkAudio({ type: "audio/mpeg", size: 9 }, new TextEncoder().encode("<script>x"))).toBe("content");
  });
});
