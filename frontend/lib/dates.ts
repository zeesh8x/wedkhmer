import type { Locale } from "@/types";
// Own formatter: identical output on server and every browser, including ones with limited km-KH data.
const KM_MONTHS = ["មករា","កុម្ភៈ","មីនា","មេសា","ឧសភា","មិថុនា","កក្កដា","សីហា","កញ្ញា","តុលា","វិច្ឆិកា","ធ្នូ"];
const KM_DAYS = ["អាទិត្យ","ចន្ទ","អង្គារ","ពុធ","ព្រហស្បតិ៍","សុក្រ","សៅរ៍"];
const EN_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const EN_DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
export const kmDigits = (v: string | number) => String(v).replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[Number(d)]);
export const num = (v: number, l: Locale) => (l === "km" ? kmDigits(v) : String(v));
function parse(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 ? d : null;
}
export function formatDate(iso: string, l: Locale) {
  const d = parse(iso);
  if (!d) return "";
  const [w, day, mo, y] = [d.getUTCDay(), d.getUTCDate(), d.getUTCMonth(), d.getUTCFullYear()];
  return l === "km" ? `ថ្ងៃ${KM_DAYS[w]} ទី${kmDigits(day)} ខែ${KM_MONTHS[mo]} ឆ្នាំ${kmDigits(y)}` : `${EN_DAYS[w]}, ${day} ${EN_MONTHS[mo]} ${y}`;
}
export function formatTime(t: string, l: Locale) {
  const m = /^(\d{2}):(\d{2})$/.exec(t);
  if (!m) return "";
  const h = +m[1], h12 = h % 12 || 12;
  if (l === "km") return `ម៉ោង ${kmDigits(h12)}:${kmDigits(m[2])} ${h < 12 ? "ព្រឹក" : h < 18 ? "រសៀល" : "ល្ងាច"}`;
  return `${h12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}
/** Wedding times are Cambodia local time (UTC+7, no daylight saving). */
export const toInstant = (date: string, time: string) => new Date(`${date}T${time || "00:00"}:00+07:00`).getTime();
export function countdown(target: number, now: number) {
  const s = Math.max(0, Math.floor((target - now) / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}
