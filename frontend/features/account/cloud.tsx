"use client";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { Cloud, CloudOff } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { cloudStatus, onCloudStatus, resolveConflict, syncDraft } from "@/lib/draft";
import { cn } from "@/lib/utils";
/** Says where the work actually is. Reloads the page after taking the other version so every field is fresh. */
export function CloudNote() {
  const { t } = useI18n(); const c = t.cloud;
  const s = useSyncExternalStore(onCloudStatus, cloudStatus, () => "local" as const);
  useEffect(() => { void syncDraft(); const again = () => void syncDraft(); window.addEventListener("online", again); return () => window.removeEventListener("online", again); }, []);
  const bad = s === "conflict" || s === "error" || s === "offline";
  const act = "underline underline-offset-4";
  return <p aria-live="polite" data-testid="cloud-status" className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm", bad ? "text-red-800" : "text-muted")}>
    <span className="flex items-center gap-1.5">{s === "synced" || s === "syncing" ? <Cloud className="size-4 text-success" /> : <CloudOff className="size-4" />}{c[s]}</span>
    {s === "local" && <Link className={act} href="/login?next=/create">{c.signIn}</Link>}
    {(s === "error" || s === "offline") && <button type="button" className={act} onClick={() => void syncDraft()}>{c.retry}</button>}
    {s === "conflict" && <><button type="button" className={act} onClick={() => resolveConflict("theirs").then(() => location.reload())}>{c.theirs}</button><button type="button" className={act} onClick={() => void resolveConflict("mine")}>{c.mine}</button></>}
  </p>;
}
