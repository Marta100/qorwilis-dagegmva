import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** One labelled control: the label wraps it, so no id is needed. For groups of buttons use Field + FieldTitle. */
export function FormField({ label, hint, className, children }: { label: React.ReactNode; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <Label className={cn("flex-col items-stretch gap-2 select-auto", className)}>
      <span>{label}</span>
      <span className="block font-normal">{children}</span>
      {hint && <span className="text-sm font-normal text-muted-foreground">{hint}</span>}
    </Label>
  );
}
