import { ReplyInbox } from "@/features/account/guests";
import { Blessings } from "@/features/dashboard/pages";
import { getSession } from "@/services/session";
export default async function Page() { return (await getSession()).mode === "in" ? <ReplyInbox /> : <Blessings />; }
