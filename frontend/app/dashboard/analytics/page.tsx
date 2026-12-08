import { redirect } from "next/navigation";
import { Analytics } from "@/features/dashboard/pages";
import { getSession } from "@/services/session";
/** View statistics are not collected yet, so signed-in couples see their real reply counts instead of sample charts. */
export default async function Page() { if ((await getSession()).mode === "in") redirect("/dashboard/guests"); return <Analytics />; }
