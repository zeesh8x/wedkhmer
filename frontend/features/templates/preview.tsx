"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Monitor, Play, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Invitation } from "@/features/invitation/invitation";
import { useI18n } from "@/i18n/provider";
import { emptyWedding, loadDraft, saveDraft } from "@/lib/draft";
import { cn } from "@/lib/utils";
import { demoWedding } from "@/mocks/wedding";
import type { Plan, Template } from "@/types";
import { FavouriteButton, priceLabel } from "./template-card";
export function TemplatePreview({ template, plan }: { template: Template; plan: Plan }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [bride, setBride] = useState(""); const [groom, setGroom] = useState("");
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [play, setPlay] = useState(0);
  const [busy, setBusy] = useState(false);
  const khmer = (s: string) => /\p{Script=Khmer}/u.test(s);
  const part = (v: string, en: string, km: string) => (!v.trim() ? [en, km] : khmer(v) ? ["", v] : [v, ""]);
  const [bEn, bKm] = part(bride, demoWedding.brideName, demoWedding.brideNameKm!);
  const [gEn, gKm] = part(groom, demoWedding.groomName, demoWedding.groomNameKm!);
  const wedding = { ...demoWedding, animation: undefined, music: undefined, templateSlug: template.slug, brideName: bEn, brideNameKm: bKm, groomName: gEn, groomNameKm: gKm, language: template.languages.length > 1 ? ("both" as const) : template.languages[0] };
  async function customise() {
    setBusy(true);
    try {
      const d = await loadDraft(); const w = d?.wedding ?? emptyWedding();
      await saveDraft({ step: d?.step ?? 0, savedAt: new Date().toISOString(), wedding: { ...w, templateSlug: template.slug, colors: undefined, animation: undefined, design: undefined, ...(bride && (khmer(bride) ? { brideNameKm: bride } : { brideName: bride })), ...(groom && (khmer(groom) ? { groomNameKm: groom } : { groomName: groom })) } });
    } catch { /* the wizard reports storage problems itself */ }
    router.push("/create");
  }
  return <div className="wrap grid gap-10 py-10 lg:grid-cols-[23rem_1fr] lg:py-16">
    <div><h1 className="h2">{template.name[locale]}</h1><p className="mt-3 text-muted">{template.description[locale]}</p>
      <p className="mt-6 flex items-baseline gap-2"><span className="font-display text-4xl text-wine">{priceLabel(plan.price_usd, t.common.free)}</span><span className="text-muted">{t.preview.plan}: {plan.name[locale]}</span></p>
      <p className="mt-2 text-sm"><span className="font-semibold">{t.preview.languages}:</span> {template.languages.map((l) => t.langs[l]).join(", ")}</p>
      <fieldset className="mt-7 space-y-3 border-t border-gold/50 pt-5"><legend className="h3 !text-xl">{t.preview.tryNames}</legend>
        <Field label={t.preview.bride}><Input value={bride} maxLength={60} placeholder={locale === "km" ? "សុខា" : "Sokha"} onChange={(e) => setBride(e.target.value)} /></Field>
        <Field label={t.preview.groom}><Input value={groom} maxLength={60} placeholder={locale === "km" ? "ដារ៉ា" : "Dara"} onChange={(e) => setGroom(e.target.value)} /></Field>
      </fieldset>
      <div className="mt-5 flex gap-2"><Button size="lg" className="flex-1" disabled={busy} onClick={customise}>{t.preview.customise}</Button><FavouriteButton slug={template.slug} /></div>
      <p className="mb-2 mt-8 font-semibold">{t.preview.features}</p><ul className="space-y-1.5">{t.preview.featureList.map((f) => <li key={f} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-success" />{f}</li>)}</ul>
    </div>
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap justify-center gap-2">
        {([["mobile", Smartphone], ["desktop", Monitor]] as const).map(([d, I]) => <Button key={d} variant={device === d ? "primary" : "outline"} size="sm" aria-pressed={device === d} onClick={() => setDevice(d)}><I />{t.preview[d]}</Button>)}
        <Button variant="ghost" size="sm" onClick={() => setPlay(play + 1)}><Play />{t.preview.opening}</Button>
      </div>
      {/* The transform makes this frame the containing block for the invitation's fixed layers. */}
      <div data-testid="preview-frame" className={cn("relative mx-auto transform-gpu overflow-hidden border border-gold bg-white shadow-2xl", device === "mobile" ? "max-w-[390px] rounded-[2.25rem] border-[9px] !border-wine-dark" : "max-w-full")}>
        <div key={`${play}-${device}`} className="h-[44rem]">
          <div className="h-full overflow-y-auto [&_[inert]]:!h-full"><Invitation wedding={wedding} template={template} initialLang={locale} opening={play > 0} /></div>
        </div>
      </div>
    </div>
  </div>;
}
