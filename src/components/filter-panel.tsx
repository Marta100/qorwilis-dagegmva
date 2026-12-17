"use client";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Phones: extra filters fold behind one button so results start on the first screen. Desktop: always open. */
export function FilterPanel({ label, count, children, className }: { label: string; count: number; children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center justify-center gap-2 rounded-full border bg-background px-4 text-sm font-medium md:hidden"
      >
        {label}
        {count > 0 && <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">{count}</span>}
        <ChevronDown aria-hidden className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      <div className={cn(className, !open && "max-md:hidden")}>{children}</div>
    </>
  );
}
