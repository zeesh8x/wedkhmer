import { Suspense } from "react";
import { GuestBook } from "@/features/account/guests";
import { Guests } from "@/features/dashboard/guests";
import { getSession } from "@/services/session";
export default async function Page({ searchParams }: { searchParams: Promise<{ wedding?: string }> }) {
  if ((await getSession()).mode === "in") return <GuestBook initial={(await searchParams).wedding} />;
  return <Suspense><Guests /></Suspense>;
}
