import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/auth-form";
import { getSession } from "@/services/session";
export default async function Page() {
  if ((await getSession()).mode === "in") redirect("/dashboard");
  return <AuthForm mode="login" />;
}
