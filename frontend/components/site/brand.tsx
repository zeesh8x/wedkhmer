import Link from "next/link";
import { cn } from "@/lib/utils";
export const Mark = ({ className }: { className?: string }) => <svg aria-hidden viewBox="0 0 32 32" className={cn("size-8 text-gold", className)} fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M16 3C21 10 22 15 16 22C10 15 11 10 16 3ZM16 22C7 22 4 16 4 11C11 12 15 15 16 22ZM16 22C25 22 28 16 28 11C21 12 17 15 16 22ZM6 27H26" /></svg>;
export const Brand = ({ light }: { light?: boolean }) => <Link href="/" className="flex items-center gap-2"><Mark /><span className={cn("font-display text-2xl font-semibold", light ? "text-ivory" : "text-wine")}>WedKhmer</span></Link>;
