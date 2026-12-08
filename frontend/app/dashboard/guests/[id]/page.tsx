import { redirect } from "next/navigation";
import { GuestDetail } from "@/features/dashboard/guests";
import { getSession } from "@/services/session";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { if ((await getSession()).mode === "in") redirect("/dashboard/guests"); return <GuestDetail id={(await params).id} />; }
