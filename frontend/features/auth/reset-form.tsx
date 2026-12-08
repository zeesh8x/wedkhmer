"use client";
import Link from "next/link";
import { useState } from "react";
import { Brand } from "@/components/site/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { useI18n } from "@/i18n/provider";
import { api, ApiError } from "@/lib/api";
/** The token travels after "#", so it never reaches server logs or other sites. */
export function ResetForm() {
  const { t } = useI18n(); const a = t.auth;
  const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    if (password.length < 8) return setError(a.errPassword);
    setBusy(true);
    try { await api("/auth/reset-password", { json: { token: location.hash.slice(1), password } }); setDone(true); }
    catch (x) { const s = x instanceof ApiError ? x.status : -1; setError(s === 400 || s === 422 ? a.badLink : s === 503 || s === 0 ? a.unavailable : s === 429 ? a.errRate : a.errGeneric); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto flex min-h-dvh max-w-md flex-col p-6"><div className="flex justify-between"><Brand /><LanguageSwitch /></div>
    <div className="my-auto py-12"><h1 className="h2 mb-8">{a.resetTitle}</h1>
      {done ? <p role="status">{a.resetDone}</p> : <form noValidate onSubmit={submit} className="space-y-4"><Field label={a.newPassword} hint={a.passwordHint} error={error || undefined}><Input type="password" autoComplete="new-password" maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} /></Field><Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? a.working : a.resetSave}</Button></form>}
      <Button asChild variant="link" className="mt-6"><Link href="/login">{a.toLogin}</Link></Button></div></main>;
}
