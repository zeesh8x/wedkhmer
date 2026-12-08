/** DEMO DATA. Fictional couple, families, venues and guests. Used only for previews and development. */
import type { Blessing, Guest, Rsvp, Wedding } from "@/types";
const maps = "https://www.google.com/maps/search/?api=1&query=Phnom+Penh";
export const demoWedding: Wedding = {
  slug: "sokha-dara", brideName: "Sokha", brideNameKm: "សុខា", groomName: "Dara", groomNameKm: "ដារ៉ា",
  brideParents: "លោក ចាន់ វណ្ណា និង លោកស្រី គឹម ស្រីមុំ", groomParents: "លោក ហេង សុផល និង លោកស្រី លី ចន្ថា",
  type: "wedding", language: "both", templateSlug: "royal-khmer", animation: "envelope", music: { kind: "preset", id: "morning-blessing" },
  events: [
    { id: "e1", name: "Engagement Ceremony", nameKm: "ពិធីភ្ជាប់ពាក្យ", date: "2027-02-13", start: "07:00", end: "08:30", venue: "Bride's family home (sample)", address: "Khan Sen Sok, Phnom Penh", mapsUrl: maps, description: "" },
    { id: "e2", name: "Wedding Ceremony", nameKm: "ពិធីរៀបអាពាហ៍ពិពាហ៍", date: "2027-02-13", start: "09:00", end: "11:30", venue: "Bride's family home (sample)", address: "Khan Sen Sok, Phnom Penh", mapsUrl: maps, description: "" },
    { id: "e3", name: "Wedding Reception", nameKm: "ពិធីជប់លៀង", date: "2027-02-13", start: "18:00", venue: "Lotus Garden Hall (sample venue)", address: "Khan Chbar Ampov, Phnom Penh", mapsUrl: maps, description: "" },
  ],
  photos: [
    { id: "p3", role: "couple", src: "/samples/hero.jpg" }, { id: "p1", role: "bride", src: "/samples/portrait-bride.jpg" }, { id: "p2", role: "groom", src: "/samples/portrait-groom.jpg" },
    { id: "p4", role: "prewedding", src: "/samples/gallery-1.jpg" }, { id: "p5", role: "prewedding", src: "/samples/gallery-2.jpg" }, { id: "p6", role: "family", src: "/samples/gallery-3.jpg" },
  ],
  qr: { src: "/samples/sample-qr.svg", recipient: "SOKHA & DARA (SAMPLE)", bank: "Sample Bank", isSample: true },
  message: {
    en: "With joyful hearts, our families invite you to witness our union and share in the blessings of our wedding day.",
    km: "យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ ឯកឧត្តម លោកជំទាវ លោក លោកស្រី អ្នកនាងកញ្ញា ចូលរួមជាអធិបតី និងជាភ្ញៀវកិត្តិយស ក្នុងពិធីរៀបអាពាហ៍ពិពាហ៍កូនរបស់យើងខ្ញុំ។",
  },
};
const g = (id: string, token: string, name: string, household: string, max: number, category: string, language: "km" | "en" = "km"): Guest =>
  ({ id, token, name, household, phone: "012 000 " + id.slice(1).padStart(3, "0"), type: max > 1 ? "household" : "individual", maxAttendees: max, language, category, askNames: max > 1 });
export const demoGuests: Guest[] = [
  g("g1", "7f3ka9d2m4qx8rvt", "Chan Family", "គ្រួសារ ចាន់", 5, "Bride's family"),
  g("g2", "b82nq5wz1hc6ye3s", "Dara's Relatives", "គ្រួសារ ហេង", 4, "Groom's family"),
  g("g3", "m4t9xj2pv7ka5ldn", "Srey Neang", "", 1, "Friend"),
  g("g4", "q6w1ez8ry3ui0opa", "Mr. Vibol", "", 2, "Colleague", "en"),
  g("g5", "z3x7cv9bn2mq5wet", "Lim Family", "គ្រួសារ លឹម", 6, "Friend"),
  g("g6", "h5j8kl1zx4cv7bnm", "Anna Taylor", "", 1, "Friend", "en"),
];
export const demoRsvps: Rsvp[] = [
  { guestId: "g1", attending: true, count: 4, names: [], message: "សូមជូនពរឱ្យសុភមង្គល!", at: "2026-11-28T09:12:00+07:00" },
  { guestId: "g3", attending: true, count: 1, names: [], message: "So happy for you both.", at: "2026-11-29T18:40:00+07:00" },
  { guestId: "g6", attending: false, count: 0, names: [], message: "Wishing you a beautiful day from afar.", at: "2026-11-30T07:05:00+07:00" },
];
export const demoBlessings: Blessing[] = [
  { id: "b1", name: "Chan Family", amount: 100, currency: "USD", message: "សូមជូនពរឱ្យស្រលាញ់គ្នាយូរអង្វែង", at: "2026-11-28T09:20:00+07:00", verification_status: "unverified" },
  { id: "b2", name: "Srey Neang", amount: 120000, currency: "KHR", message: "Congratulations!", at: "2026-11-29T18:45:00+07:00", verification_status: "unverified" },
];
export const demoViews = [4, 9, 6, 14, 22, 17, 31, 26, 19, 28, 35, 24, 41, 38];
