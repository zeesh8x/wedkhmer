import type { Metadata } from "next";
import { DraftInvitation } from "@/features/invitation/public";
import { getTemplates } from "@/services/catalog";
export const metadata: Metadata = { robots: { index: false } };
export default async function Page() { return <DraftInvitation templates={await getTemplates()} />; }
