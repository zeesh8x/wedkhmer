export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_BYTES = 8 * 1024 * 1024;
export type FileError = "type" | "size" | "content";
export function checkFile(f: { type: string; size: number }): FileError | null {
  if (!ACCEPTED_TYPES.includes(f.type)) return "type";
  if (f.size > MAX_BYTES) return "size";
  return null;
}
/** Checks the file's first bytes, so a renamed file is not accepted on its extension alone. */
export function sniffImage(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}
/** Validates, downsizes and re-encodes an image (re-encoding also drops EXIF/GPS data). */
export async function prepareImage(file: File, opts: { max?: number; lossless?: boolean } = {}): Promise<{ src: string } | { error: FileError }> {
  const bad = checkFile(file);
  if (bad) return { error: bad };
  if (!sniffImage(new Uint8Array(await file.slice(0, 12).arrayBuffer()))) return { error: "content" };
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, (opts.max ?? 1600) / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    // QR codes stay lossless so they remain scannable.
    return { src: opts.lossless ? c.toDataURL("image/png") : c.toDataURL("image/webp", 0.82) };
  } catch { return { error: "content" }; }
}
