"use client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Phones: extra filters fold behind one button so results start on the first screen. Desktop: always open. */
export function FilterPanel({ label, count, children, className }: { label: string; count: number; children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="md:hidden"
      >
        {label}
        {count > 0 && <Badge>{count}</Badge>}
        <ChevronDown aria-hidden className={cn("transition-transform", open && "rotate-180")} />
      </Button>
      <div className={cn(className, !open && "max-md:hidden")}>{children}</div>
    </>
  );
}
