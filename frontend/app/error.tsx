"use client";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/provider";
export default function Error({ reset }: { reset: () => void }) { const { t } = useI18n(); return <main className="grid min-h-dvh place-content-center p-8 text-center"><h1 className="h2">{t.error.title}</h1><Button className="mx-auto mt-6" onClick={reset}>{t.error.retry}</Button></main>; }
