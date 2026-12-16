"use client";
import { Button } from "@/components/ui/button";

export function PrintButton({ label }: { label: string }) {
  return (
    <Button type="button" className="h-10 rounded-full px-5" onClick={() => window.print()}>
      🖨 {label}
    </Button>
  );
}
