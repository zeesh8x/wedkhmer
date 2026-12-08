/** CSV with formula-injection protection and a UTF-8 BOM so Excel shows Khmer correctly. */
export function toCsv(rows: (string | number | null)[][]) {
  const cell = (v: string | number | null) => {
    let s = v == null ? "" : String(v);
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}
/** Small RFC-4180 reader for guest lists saved from Excel or Google Sheets. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) { if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && src[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}
/** Columns: name, household, phone, seats, language. A header row is recognised and skipped. */
export function guestsFromCsv(text: string) {
  const rows = parseCsv(text);
  if (rows[0]?.[0]?.trim().toLowerCase() === "name") rows.shift();
  return rows.filter((r) => r[0]?.trim()).map((r) => ({ name: r[0].trim().slice(0, 100), household: (r[1] ?? "").trim().slice(0, 100), phone: (r[2] ?? "").trim().slice(0, 30), maxAttendees: Math.min(50, Math.max(1, parseInt(r[3] ?? "", 10) || 1)), language: r[4]?.trim().toLowerCase() === "en" ? ("en" as const) : ("km" as const) }));
}
export function downloadCsv(name: string, rows: (string | number | null)[][]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
export const whatsappUrl = (text: string, phone?: string) => {
  let p = (phone ?? "").replace(/\D/g, "");
  if (p.startsWith("0")) p = "855" + p.slice(1);
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
};
export const telegramUrl = (url: string, text: string) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
