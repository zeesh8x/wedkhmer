/** Pure parts of saving a draft to the account, kept apart from the browser so they can be tested. */
import type { Wedding } from "@/types";
export type FileKind = "image" | "qr" | "audio";
export const isLocalFile = (src?: string) => !!src?.startsWith("data:");
export const isEmptyWedding = (w: Wedding) => !(w.brideName || w.brideNameKm || w.groomName || w.groomNameKm || w.templateSlug || w.photos.length || w.qr || w.events.some((e) => e.name || e.nameKm || e.date || e.venue));
export function localFiles(w: Wedding): { src: string; kind: FileKind; name: string }[] {
  const out: { src: string; kind: FileKind; name: string }[] = w.photos.filter((p) => isLocalFile(p.src)).map((p, i) => ({ src: p.src, kind: "image" as const, name: `photo-${i + 1}` }));
  if (w.qr && isLocalFile(w.qr.src)) out.push({ src: w.qr.src, kind: "qr", name: "khqr" });
  if (w.music?.kind === "upload" && isLocalFile(w.music.src)) out.push({ src: w.music.src, kind: "audio", name: w.music.name });
  return out;
}
/** Swaps on-device files for their uploaded addresses. */
export function withUploads(w: Wedding, urls: Map<string, string>): Wedding {
  const swap = (s: string) => urls.get(s) ?? s;
  return { ...w, photos: w.photos.map((p) => ({ ...p, src: swap(p.src) })), qr: w.qr && { ...w.qr, src: swap(w.qr.src) }, music: w.music?.kind === "upload" ? { ...w.music, src: swap(w.music.src) } : w.music };
}
/** What may be sent before the files exist on the server. */
export function withoutLocalFiles(w: Wedding): Wedding {
  return { ...w, photos: w.photos.filter((p) => !isLocalFile(p.src)), qr: w.qr && isLocalFile(w.qr.src) ? null : w.qr, music: w.music?.kind === "upload" && isLocalFile(w.music.src) ? undefined : w.music };
}
export function dataUrlToBlob(url: string): Blob {
  const [head, data] = url.split(",", 2);
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: head.slice(5).split(";")[0] });
}
