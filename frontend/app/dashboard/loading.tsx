import { getI18n } from "@/i18n/server";
import { Mark } from "@/components/site/brand";
export default async function Loading() { const { t } = await getI18n(); return <div role="status" className="grid min-h-[60dvh] place-content-center justify-items-center gap-3"><Mark className="size-12 animate-pulse" /><p className="text-muted">{t.common.loading}</p></div>; }
