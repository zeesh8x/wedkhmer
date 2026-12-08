import { cn } from "@/lib/utils";
export const inputClass = "w-full min-h-11 rounded-[3px] border border-line bg-white px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-gold aria-[invalid=true]:border-red-700";
export const Input = ({ className, ...p }: React.ComponentProps<"input">) => <input {...p} className={cn(inputClass, className)} />;
export const Textarea = ({ className, ...p }: React.ComponentProps<"textarea">) => <textarea {...p} className={cn(inputClass, className)} />;
export const Select = ({ className, ...p }: React.ComponentProps<"select">) => <select {...p} className={cn(inputClass, className)} />;
export function Field({ label, error, hint, className, children }: { label: string; error?: string; hint?: string; className?: string; children: React.ReactNode }) {
  return <div className={className}><label className="block text-sm font-semibold">{label}<span className="mt-1.5 block font-normal">{children}</span></label>
    {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}{error && <p role="alert" className="mt-1 text-sm text-red-800">{error}</p>}</div>;
}
