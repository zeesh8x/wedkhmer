"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { Button } from "./button";
export function CopyButton({ path, variant = "outline", size = "md" }: { path: string; variant?: "outline" | "primary" | "gold" | "ghost"; size?: "md" | "sm" }) {
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  return <span className="inline-flex flex-col"><Button variant={variant} size={size} onClick={async () => {
    try { await navigator.clipboard.writeText(location.origin + path); setState("ok"); } catch { setState("fail"); }
    setTimeout(() => setState("idle"), 4000);
  }}>{state === "ok" ? <Check /> : <Copy />}<span aria-live="polite">{state === "ok" ? t.common.copied : t.common.copy}</span></Button>
    {state === "fail" && <span role="alert" className="mt-1 max-w-xs text-sm">{t.common.copyFailed} <code className="break-all">{path}</code></span>}</span>;
}
