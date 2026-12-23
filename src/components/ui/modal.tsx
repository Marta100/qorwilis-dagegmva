"use client";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n/client";

/** The house dialog: shadcn Dialog with a title and a translated close button. */
export function Modal({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className={className}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="min-w-0">{children}</div>
        <DialogClose render={<Button type="button" variant="ghost" size="icon-sm" className="absolute right-3 top-3 sm:right-6 sm:top-6" aria-label={t.common.close} />}>
          <XIcon aria-hidden />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
