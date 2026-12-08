import { AccountSettings } from "@/features/account/settings";
import { SettingsPage } from "@/features/dashboard/pages";
import { getSession } from "@/services/session";
export default async function Page() {
  const session = await getSession();
  return <><SettingsPage />{session.mode === "in" && <AccountSettings user={session.user} />}</>;
}
