import type { Metadata } from "next";
import { ResetForm } from "@/features/auth/reset-form";
export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer" };
export default function Page() { return <ResetForm />; }
