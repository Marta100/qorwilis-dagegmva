"use client";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Copies text to the clipboard and shows a toast. */
export function CopyButton({
  text,
  label,
  icon,
  toastText,
  variant = "default",
  className,
}: {
  text: string;
  label: string;
  icon?: React.ReactNode;
  toastText: string;
  variant?: "default" | "outline" | "secondary";
  className?: string;
}) {
  const toast = useToast();
  return (
    <Button
      type="button"
      variant={variant}
      className={cn("rounded-full", className)}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          // Older browsers / insecure context: fall back to a hidden textarea.
          const el = document.createElement("textarea");
          el.value = text;
          document.body.appendChild(el);
          el.select();
          document.execCommand("copy");
          el.remove();
        }
        toast(toastText);
      }}
    >
      {icon}
      {label}
    </Button>
  );
}
