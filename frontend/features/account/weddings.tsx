"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Eye, PenLine, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { PageHead } from "@/features/dashboard/shell";
import { useI18n } from "@/i18n/provider";
import { api, type Saved, type User } from "@/lib/api";
import { clearDraft, loadDraft, openSaved, syncDraft } from "@/lib/draft";
import { formatDate } from "@/lib/dates";
import { CloudNote } from "./cloud";

export function MyWeddings({ user }: { user: User }) {
  const { t, locale } = useI18n(); const c = t.cloud; const router = useRouter();
  const [items, setItems] = useState<Saved[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [links, setLinks] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ items: Saved[] }>("/weddings?page_size=100").then((r) => { setItems(r.items); setFailed(false); }, () => setFailed(true)), []);
  useEffect(() => { void syncDraft().then(load); }, [load]);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setFailed(false); try { await fn(); } catch { setFailed(true); } finally { setBusy(false); } };
  /** Make sure the current draft is safe before another one takes its place. */
  async function release() {
    await syncDraft();
    const d = await loadDraft();
    return !d?.dirty || confirm(c.unsaved);
  }
  const edit = (w: Saved) => run(async () => {
    const d = await loadDraft();
    if (d?.remote?.id !== w.id) { if (!(await release())) return; await openSaved(await api<Saved>(`/weddings/${w.id}`), user.id); }
    router.push("/create");
  });
  const fresh = () => run(async () => { if (!(await release())) return; await clearDraft(); router.push("/create"); });
  const remove = (w: Saved) => run(async () => {
    if (!confirm(c.removeConfirm)) return;
    await api(`/weddings/${w.id}`, { method: "DELETE" });
    if ((await loadDraft())?.remote?.id === w.id) await clearDraft();
    await load();
  });
  const share = (w: Saved) => run(async () => { await syncDraft(); const r = await api<{ token: string }>(`/weddings/${w.id}/preview-link`, { method: "POST" }); setLinks((l) => ({ ...l, [w.id]: `/p/${r.token}` })); });
  const revoke = (w: Saved) => run(async () => { await api(`/weddings/${w.id}/preview-link`, { method: "DELETE" }); setLinks((l) => ({ ...l, [w.id]: null })); });

  return <><PageHead title={c.mine_title}><Button onClick={fresh} disabled={busy}><Plus />{c.newWedding}</Button></PageHead>
    <div className="mb-4"><CloudNote onlyIfDraft /></div>
    {failed && <p role="alert" className="mb-4 border-l-2 border-red-700 bg-red-50 p-3 text-red-900">{c.failed} <button type="button" className="underline" onClick={() => void load()}>{c.retry}</button></p>}
    {items === null ? !failed && <p role="status">{t.common.loading}</p> : !items.length ? <p className="border border-dashed border-gold p-10 text-center">{c.empty}</p> :
      <ul className="divide-y divide-line border border-line bg-white">{items.map((x) => { const w = x.wedding; const link = links[x.id];
        const title = [locale === "km" ? w.brideNameKm || w.brideName : w.brideName || w.brideNameKm, locale === "km" ? w.groomNameKm || w.groomName : w.groomName || w.groomNameKm].filter(Boolean).join(" & ") || c.untitled;
        return <li key={x.id} className="space-y-3 p-4 sm:p-5" data-testid="saved-wedding">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="h3 [overflow-wrap:anywhere]">{title}</h2><p className="text-sm text-muted">{c.updated} {formatDate(x.updatedAt.slice(0, 10), locale)}</p></div>
            <div className="flex flex-wrap gap-2"><Button size="sm" variant="gold" asChild><Link href={`/checkout?wedding=${x.id}`}>{x.publicSlug ? t.pay.manage : t.pay.publish}</Link></Button>{x.plan && <Button size="sm" variant="outline" asChild><Link href={`/dashboard/guests?wedding=${x.id}`}>{t.dash.nav.guests}</Link></Button>}<Button size="sm" onClick={() => edit(x)} disabled={busy}><PenLine />{c.edit}</Button><Button size="sm" variant="outline" onClick={() => share(x)} disabled={busy || !w.templateSlug}><Eye />{link ? c.shareAgain : c.share}</Button><Button size="sm" variant="ghost" className="text-red-800" onClick={() => remove(x)} disabled={busy}><Trash2 />{c.remove}</Button></div></div>
          {x.publicSlug && <p className="text-sm"><a className="text-success underline" href={`/i/${x.publicSlug}`} target="_blank" rel="noopener">{t.pay.isLive}</a></p>}
          {!w.templateSlug && <p className="text-sm text-muted">{c.needTemplate}</p>}
          {link && <div className="border border-gold bg-ivory p-3" data-testid="preview-link"><p className="text-sm">{c.linkNote}</p><div className="mt-3 flex flex-wrap items-start gap-2"><CopyButton path={link} size="sm" variant="primary" /><Button asChild size="sm" variant="outline"><Link href={link} target="_blank">{c.open}</Link></Button></div></div>}
          <p><button type="button" className="text-sm text-muted underline" onClick={() => revoke(x)} disabled={busy}>{c.revoke}</button> {link === null && <span role="status" className="text-sm text-success">{c.revoked}</span>}</p>
        </li>; })}</ul>}
  </>;
}
