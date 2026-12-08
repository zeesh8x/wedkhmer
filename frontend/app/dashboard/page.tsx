import { MyWeddings } from "@/features/account/weddings";
import { Overview } from "@/features/dashboard/overview";
import { demoWedding } from "@/mocks/wedding";
import { getTemplates } from "@/services/catalog";
import { getSession } from "@/services/session";
export default async function Page() {
  const session = await getSession();
  if (session.mode === "in") return <MyWeddings user={session.user} />;
  const all = await getTemplates();
  return <Overview template={all.find((x) => x.slug === demoWedding.templateSlug) ?? all[0]} />;
}
