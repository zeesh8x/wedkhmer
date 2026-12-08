import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminPanel } from "@/features/commerce/admin";
import { getPlans } from "@/services/catalog";
import { getSession } from "@/services/session";
export const metadata: Metadata = { robots: { index: false } };
export default async function Page() {
  const session = await getSession();
  if (session.mode === "out") redirect("/login?next=/admin");
  if (session.mode !== "in" || session.user.role !== "admin") notFound();
  return <AdminPanel plans={await getPlans()} />;
}
