import { Pay } from "@/features/commerce/pay";
import { Checkout } from "@/features/wizard/checkout";
import { getPlans, getTemplates } from "@/services/catalog";
import { getSession } from "@/services/session";
export default async function Page({ searchParams }: { searchParams: Promise<{ wedding?: string }> }) {
  const [templates, plans, session, query] = await Promise.all([getTemplates(), getPlans(), getSession(), searchParams]);
  const id = /^[0-9a-f-]{36}$/.test(query.wedding ?? "") ? query.wedding : undefined;
  return session.mode === "in" ? <Pay plans={plans} weddingId={id} /> : <Checkout templates={templates} plans={plans} />;
}
