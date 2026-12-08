import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
export const buttonVariants = cva("inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] px-5 py-2 text-[15px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0", {
  variants: { variant: {
    primary: "bg-wine text-ivory hover:bg-wine-dark", gold: "bg-gold text-wine-dark hover:bg-gold-soft",
    outline: "border border-gold bg-transparent hover:bg-gold-soft/30", ghost: "hover:bg-cream", link: "min-h-0 px-0 underline decoration-gold underline-offset-4",
  }, size: { md: "", sm: "min-h-9 px-3 text-sm", lg: "min-h-13 px-7 text-base", icon: "size-11 px-0" } },
  defaultVariants: { variant: "primary", size: "md" },
});
export function Button({ className, variant, size, asChild, ...p }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const C = asChild ? Slot : "button";
  return <C type={asChild ? undefined : "button"} {...p} className={cn(buttonVariants({ variant, size }), className)} />;
}
