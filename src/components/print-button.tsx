"use client";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton({ label }: { label: string }) {
  return (
    <Button type="button" className="h-11 rounded-full px-5" onClick={() => window.print()}>
      <Printer aria-hidden className="size-4" /> {label}
    </Button>
  );
}
