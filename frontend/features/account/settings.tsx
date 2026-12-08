"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { useI18n } from "@/i18n/provider";
import { api, ApiError, type User } from "@/lib/api";
import { clearDraft, loadDraft, syncDraft } from "@/lib/draft";

export function AccountSettings({ user }: { user: User }) {
  const { t } = useI18n(); const c = t.cloud;
  const [open, setOpen] = useState(false); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function logout() {
    setError("");
    await syncDraft();
    if ((await loadDraft())?.dirty && !confirm(c.logoutUnsaved)) return;
    try { await api("/auth/logout", { method: "POST" }); await clearDraft(); location.assign("/login"); } catch { setError(c.failed); }
  }
  async function destroy(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { await api("/auth/me", { method: "DELETE", json: { password } }); await clearDraft(); location.assign("/"); }
    catch (x) { setError(x instanceof ApiError && x.status === 403 ? c.wrongPassword : c.failed); setBusy(false); }
  }
  return <section className="border-t border-line py-5"><h2 className="h3">{c.account}</h2>
    <p className="my-2 [overflow-wrap:anywhere]">{c.signedInAs} {user.name} ({user.email})</p>
    <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={logout}>{c.logout}</Button><Button variant="ghost" className="text-red-800" onClick={() => { setPassword(""); setError(""); setOpen(true); }}>{c.deleteAccount}</Button></div>
    {error && !open && <p role="alert" className="mt-2 text-red-800">{error}</p>}
    <Modal open={open} onOpenChange={setOpen} title={c.deleteAccount} closeLabel={t.common.close}><form onSubmit={destroy} className="space-y-4"><p>{c.deleteBody}</p>
      <Field label={t.auth.password} error={error || undefined}><Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      <Button type="submit" disabled={busy || !password} className="bg-red-800">{c.deleteGo}</Button></form></Modal>
  </section>;
}
