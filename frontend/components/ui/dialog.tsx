"use client";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
export function Modal({ open, onOpenChange, title, closeLabel, children, className }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; closeLabel: string; children: React.ReactNode; className?: string }) {
  return <D.Root open={open} onOpenChange={onOpenChange}><D.Portal>
    <D.Overlay className="fixed inset-0 z-40 bg-wine-dark/70" />
    <D.Content aria-describedby={undefined} className={cn("fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[min(94vw,36rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto border border-gold bg-ivory p-5 shadow-2xl sm:p-7", className)}>
      <div className="mb-4 flex items-center justify-between gap-4"><D.Title className="h3">{title}</D.Title><D.Close aria-label={closeLabel} className="grid size-11 place-items-center hover:bg-cream"><X className="size-5" /></D.Close></div>
      {children}
    </D.Content></D.Portal></D.Root>;
}
