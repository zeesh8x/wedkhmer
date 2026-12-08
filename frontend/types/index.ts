export type Locale = "en" | "km";
export type InvitationLanguage = Locale | "both";
export type Localized = { en: string; km: string };
export type PlanId = "starter" | "classic" | "premium" | "royal";
export type Plan = { id: PlanId; price_usd: number; featured?: boolean; name: Localized; features: { en: string[]; km: string[] }; limits?: { publish: boolean; events: number; guests: number; replies: boolean; studio: boolean } };

export type Category = "traditional" | "modern" | "royal" | "floral" | "minimalist" | "engagement" | "reception";
export type Style = "traditional" | "elegant" | "luxury" | "romantic" | "minimal";
export type Layout = "gate" | "arch" | "column" | "split" | "fullbleed" | "medallion" | "bloom" | "portraits" | "type" | "marquee";
export type EventStyle = "timeline" | "cards" | "ledger" | "centered";
export type Ornament = "kbach" | "lotus" | "floral" | "line" | "none";
export type Animation = "gates" | "fade" | "petals" | "seal" | "envelope";
export type LatinFont = "cormorant" | "playfair" | "cinzel" | "script";
export type KhmerFont = "moul" | "koulen" | "bokor" | "battambang" | "serif";
/** Premium design-studio choices layered over a template. Its presence marks a design as customised. */
export type Design = { layout?: Layout; events?: EventStyle; ornament?: Ornament; fontLatin?: LatinFont; fontKhmer?: KhmerFont };
export type Music = { kind: "preset"; id: string } | { kind: "upload"; src: string; name: string };
export type Colors = { bg: string; surface: string; ink: string; primary: string; accent: string };

export type Template = {
  slug: string; name: Localized; description: Localized; category: Category; style: Style; plan: PlanId; languages: Locale[];
  config: { layout: Layout; events: EventStyle; ornament: Ornament; animation: Animation; khmerNames: "moul" | "serif"; samplePhoto: string; colors: Colors };
};

export type WeddingType = "wedding" | "engagement" | "reception" | "other";
export type WeddingEvent = { id: string; name: string; nameKm?: string; date: string; start: string; end?: string; venue: string; address: string; mapsUrl: string; description: string };
export type PhotoRole = "bride" | "groom" | "couple" | "prewedding" | "family";
export type Photo = { id: string; role: PhotoRole; src: string };
export type QrCode = { src: string; recipient: string; bank?: string; note?: string; isSample?: boolean };

export type Wedding = {
  slug: string; brideName: string; brideNameKm?: string; groomName: string; groomNameKm?: string;
  brideParents: string; groomParents: string; type: WeddingType; language: InvitationLanguage;
  events: WeddingEvent[]; photos: Photo[]; qr: QrCode | null; message: Localized;
  templateSlug: string; colors?: Partial<Colors>; animation?: Animation; design?: Design; music?: Music;
};

export type InvitationType = "individual" | "household";
export type Guest = {
  id: string; token: string; name: string; household: string; phone: string; email?: string; type: InvitationType;
  maxAttendees: number; language: Locale; category: string; askNames?: boolean;
};
export type Rsvp = { guestId: string; attending: boolean; count: number; names: string[]; message: string; at: string };
export type Blessing = { id: string; name: string; amount: number | null; currency: "USD" | "KHR"; message: string; at: string; verification_status: "unverified" | "verified" };
