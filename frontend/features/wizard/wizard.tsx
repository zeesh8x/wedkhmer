"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Brand } from "@/components/site/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { Button } from "@/components/ui/button";
import { CloudNote } from "@/features/account/cloud";
import { Cover } from "@/features/invitation/cover";
import { useI18n } from "@/i18n/provider";
import { clearDraft, emptyWedding, loadDraft, saveDraft } from "@/lib/draft";
import { requiredPlan } from "@/lib/studio";
import { cn, slugify } from "@/lib/utils";
import { demoWedding } from "@/mocks/wedding";
import type { Plan, Template, Wedding } from "@/types";
import { CoupleStep, EventsStep, MessageStep, PhotosStep, QrStep, ReviewStep, TemplateStep, type StepProps } from "./steps";
import { firstInvalid, validateStep, type WizardError } from "./validate";

export function Wizard({ templates, plans }: { templates: Template[]; plans: Plan[] }) {
  const { t, locale } = useI18n(); const s = t.wizard;
  const router = useRouter(); const params = useSearchParams();
  const [w, setW] = useState<Wedding | null>(null);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, WizardError>>({});
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const latest = useRef<{ w: Wedding; step: number } | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    loadDraft().catch(() => { setStatus("error"); return undefined; }).then((d) => {
      const wedding = d?.wedding ?? emptyWedding();
      setW(wedding);
      const asked = Number(params.get("step"));
      const target = asked >= 1 && asked <= 7 ? asked - 1 : d?.step ?? 0;
      setStep(firstInvalid(wedding, target) ?? target);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const flush = useCallback(async () => {
    if (!latest.current || !dirty.current) return true;
    dirty.current = false;
    try { await saveDraft({ wedding: latest.current.w, step: latest.current.step, savedAt: new Date().toISOString() }); setStatus("saved"); return true; }
    catch { dirty.current = true; setStatus("error"); return false; }
  }, []);
  useEffect(() => {
    if (!w) return;
    if (latest.current) { dirty.current = true; setStatus("saving"); }
    latest.current = { w, step };
    const id = setTimeout(flush, 500);
    return () => clearTimeout(id);
  }, [w, step, flush]);
  useEffect(() => { const h = () => void flush(); window.addEventListener("pagehide", h); return () => { window.removeEventListener("pagehide", h); void flush(); }; }, [flush]);

  const set: StepProps["set"] = useCallback((p) => setW((c) => {
    if (!c) return c;
    const next = { ...c, ...(typeof p === "function" ? p(c) : p) };
    next.slug = slugify(next.brideName || next.brideNameKm || "", next.groomName || next.groomNameKm || "");
    return next;
  }), []);
  useEffect(() => { if (w && Object.keys(errors).length) setErrors(validateStep(step, w)); }, [w]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!w) return <p role="status" className="p-12 text-center">{t.common.loading}</p>;
  const template = templates.find((x) => x.slug === w.templateSlug);
  const plan = template && plans.find((p) => p.id === requiredPlan(template, w));
  function goTo(target: number) {
    const bad = target > step ? firstInvalid(w!, target) : null;
    const dest = bad ?? target;
    setStep(dest); setErrors(bad === null ? {} : validateStep(bad, w!)); window.scrollTo({ top: 0 });
  }
  const openStudio = async () => { dirty.current = true; if (await flush()) router.push("/create/design"); };
  const props = { w, set, errors };
  const views = [<CoupleStep key="0" {...props} />, <EventsStep key="1" {...props} />, <PhotosStep key="2" {...props} />, <QrStep key="3" {...props} />, <MessageStep key="4" {...props} />,
    <TemplateStep key="5" {...props} templates={templates} plans={plans} initialPlan={params.get("plan") ?? undefined} openStudio={openStudio} />, <ReviewStep key="6" w={w} template={template} plan={plan} goTo={goTo} openStudio={openStudio} />];
  const showAside = step < 5;
  const sampleCover = template ?? templates[0];

  return <div className="min-h-dvh pb-28">
    <header className="border-b border-line bg-white"><div className="wrap flex h-18 items-center justify-between gap-3"><Brand /><div className="flex items-center gap-3"><Link href="/dashboard" className="hidden sm:block">{t.nav.dashboard}</Link><LanguageSwitch /></div></div></header>
    <div className="wrap py-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-muted">{s.title}</p><p aria-live="polite" className={cn("text-sm", status === "error" ? "text-red-800" : "text-muted")} data-testid="save-status">{status === "saved" ? s.saved : status === "saving" ? s.saving : s.saveError}</p></div>
      <div className="mt-1 flex justify-end"><CloudNote /></div>
      <nav aria-label={`${s.step} ${step + 1} ${s.of} 7`} className="mt-4"><ol className="grid grid-cols-7 gap-1">{s.steps.map((name, i) => <li key={name}><button type="button" onClick={() => goTo(i)} aria-current={i === step ? "step" : undefined} aria-label={name} className={cn("w-full border-t-[3px] pt-2 text-left text-sm", i === step ? "border-wine font-semibold text-wine" : i < step ? "border-gold" : "border-line text-muted")}><span className="flex items-center gap-1">{i < step && !Object.keys(validateStep(i, w)).length ? <Check className="size-4 text-success" /> : i + 1}<span className="hidden md:inline">{name}</span></span></button></li>)}</ol></nav>
      <div className={cn("mt-8 grid gap-10", showAside && "lg:grid-cols-[1fr_18rem]")}>
        <main className="min-w-0"><p className="text-sm text-muted md:hidden">{s.step} {step + 1} {s.of} 7</p><div className="mb-6 flex flex-wrap items-end justify-between gap-3"><h1 className="h2">{s.heads[step]}</h1>
          {step === 0 && <div className="flex gap-2"><Button variant="link" onClick={() => set((c) => ({ ...structuredClone(demoWedding), animation: undefined, music: undefined, design: undefined, colors: undefined, templateSlug: c.templateSlug || "kbach-heritage" }))}>{s.sample}</Button></div>}</div>
          {Object.keys(errors).length > 0 && <p role="alert" className="mb-5 border-l-2 border-red-700 bg-red-50 p-3 text-red-900">{s.fix}</p>}
          {views[step]}
          <p className="mt-10"><Button variant="link" className="text-muted" onClick={async () => { if (!confirm(s.resetConfirm)) return; dirty.current = false; latest.current = null; await clearDraft().catch(() => {}); setW(emptyWedding()); setStep(0); setErrors({}); }}>{s.reset}</Button></p>
        </main>
        {showAside && <aside className="hidden lg:block"><div className="sticky top-6 border border-gold bg-white p-2 shadow-xl" aria-hidden><Cover wedding={w} template={sampleCover} lang={w.language === "both" ? locale : w.language} /></div></aside>}
      </div>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur"><div className="wrap flex items-center justify-between gap-2 py-3">
      <Button variant="outline" disabled={step === 0} onClick={() => goTo(step - 1)}>{t.common.back}</Button>
      <div className="flex flex-wrap justify-end gap-2"><Button variant="ghost" onClick={async () => { dirty.current = true; await flush(); }} className={step < 6 ? "hidden sm:inline-flex" : ""}>{s.saveDraft}</Button>
        {step < 6 ? <Button onClick={() => goTo(step + 1)}>{t.common.next}</Button> : <Button disabled={!template} onClick={async () => { const bad = firstInvalid(w, 6); if (bad !== null) return goTo(6); dirty.current = true; if (await flush()) router.push("/checkout"); }}>{s.checkout}</Button>}</div>
    </div></div>
  </div>;
}
