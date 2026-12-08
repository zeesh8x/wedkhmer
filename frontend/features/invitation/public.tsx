"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useDraft } from "@/features/wizard/use-draft";
import { useI18n } from "@/i18n/provider";
import { useDemoStore } from "@/mocks/demo-store";
import { demoWedding } from "@/mocks/wedding";
import type { Guest, Template } from "@/types";
import { Invitation } from "./invitation";
const Missing = ({ title, body }: { title: string; body?: string }) => { const { t } = useI18n(); return <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-8 text-center"><h1 className="h2">{title}</h1>{body && <p>{body}</p>}<Button asChild variant="outline"><Link href="/">{t.notFound.home}</Link></Button></main>; };
export function PublicInvitation({ template, token, serverGuest }: { template: Template; token?: string; serverGuest?: Guest }) {
  const { t, locale } = useI18n(); const store = useDemoStore();
  const guest = token ? (store.ready ? store.guests.find((g) => g.token === token) : serverGuest) : undefined;
  if (token && !guest) return store.ready ? <Missing title={t.inv.notFound} body={t.inv.notFoundBody} /> : <p role="status" className="p-12 text-center">{t.common.loading}</p>;
  return <main><Invitation wedding={demoWedding} template={template} initialLang={guest?.language ?? locale} guest={guest} live opening /></main>;
}
export function DraftInvitation({ templates }: { templates: Template[] }) {
  const { t, locale } = useI18n(); const d = useDraft();
  if (d === undefined) return <p role="status" className="p-12 text-center">{t.common.loading}</p>;
  const x = templates.find((y) => y.slug === d?.wedding.templateSlug);
  if (!d || !x) return <Missing title={t.inv.noDraft} />;
  return <main><Invitation wedding={d.wedding} template={x} initialLang={locale} opening /></main>;
}
