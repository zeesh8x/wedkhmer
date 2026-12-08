import { isMapsUrl } from "@/lib/utils";
import type { Wedding } from "@/types";
export type WizardError = "errRequired" | "errName" | "errMaps" | "errEnd" | "templateNeeded";
/** Returns field-path → message key for one step (0-based). */
export function validateStep(step: number, w: Wedding) {
  const e: Record<string, WizardError> = {};
  if (step === 0) {
    if (!w.brideName.trim() && !w.brideNameKm?.trim()) e.brideName = "errName";
    if (!w.groomName.trim() && !w.groomNameKm?.trim()) e.groomName = "errName";
  }
  if (step === 1) {
    if (!w.events.length) e.events = "errRequired";
    w.events.forEach((v) => {
      if (!v.name.trim() && !v.nameKm?.trim()) e[`${v.id}.name`] = "errRequired";
      for (const k of ["date", "start", "venue", "address"] as const) if (!v[k].trim()) e[`${v.id}.${k}`] = "errRequired";
      if (v.mapsUrl && !isMapsUrl(v.mapsUrl)) e[`${v.id}.mapsUrl`] = "errMaps";
      if (v.end && v.start && v.end <= v.start) e[`${v.id}.end`] = "errEnd";
    });
  }
  if (step === 3 && w.qr && !w.qr.recipient.trim()) e.recipient = "errRequired";
  if (step === 5 && !w.templateSlug) e.template = "templateNeeded";
  return e;
}
/** First step before `target` that still has errors, or null. */
export function firstInvalid(w: Wedding, target: number) {
  for (let s = 0; s < target; s++) if (Object.keys(validateStep(s, w)).length) return s;
  return null;
}
