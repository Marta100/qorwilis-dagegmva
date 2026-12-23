"use client";
import { Menu, XIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useI18n } from "@/lib/i18n/client";

/** Phone and tablet menu in a side sheet. */
export function MobileMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button type="button" variant="outline" size="icon" className="xl:hidden" aria-label={label} />}>
        <Menu aria-hidden className="size-6" />
      </SheetTrigger>
      <SheetContent showCloseButton={false}>
        <SheetHeader className="flex-row items-center justify-between">
          <SheetTitle>{label}</SheetTitle>
          <SheetClose render={<Button type="button" variant="ghost" size="icon" aria-label={t.common.close} />}><XIcon aria-hidden /></SheetClose>
        </SheetHeader>
        {/* Following any link (also one inside the business dialog) closes the menu. */}
        <div className="flex flex-col gap-4 overflow-y-auto px-5 pb-6" onClick={(e) => (e.target as Element).closest("a") && setOpen(false)}>{children}</div>
      </SheetContent>
    </Sheet>
  );
}
