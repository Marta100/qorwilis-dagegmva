"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { LISTING } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

function Perks({ items }: { items: string[] }) {
  return (
    <ul className="flex-1 space-y-2.5">
      {items.map((x) => <li key={x} className="flex items-start gap-2"><Check aria-hidden className="mt-1 size-5 shrink-0 text-sage-ink" /> {x}</li>)}
    </ul>
  );
}

/** "ბიზნესისთვის / განათავსე მომსახურება": free basic listing vs paid featured placement. */
export function BusinessModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const b = t.business;
  return (
    <Modal open={open} onClose={onClose} title={b.title} className="sm:max-w-4xl">
      <p className="mb-7 text-muted-foreground">{b.subtitle}</p>
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-background shadow-none">
          <CardHeader>
            <h3 className="text-xl font-semibold">{b.freeTitle}</h3>
            <p className="mt-1 text-4xl font-semibold text-sage">{b.freePrice}</p>
            <p className="text-sm text-muted-foreground">{fmt(b.freeNote, { n: LISTING.free.freeSlots, price: LISTING.free.pricePerMonth })} {b.freeNoteAdjust}</p>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-6">
            <Perks items={[b.free1, b.free2, b.free3, b.free4]} />
            <Link href="/register?role=vendor" onClick={onClose} className={buttonVariants({ variant: "outline" })}>{b.startFree}</Link>
          </CardContent>
        </Card>
        <Card className="relative border-2 border-gold bg-champagne/40 shadow-none">
          <Badge variant="gold" className="absolute -top-4 right-5">{t.catalog.featured}</Badge>
          <CardHeader>
            <h3 className="text-xl font-semibold">{b.featuredTitle}</h3>
            <p className="mt-1 text-4xl font-semibold text-primary">{fmt(b.featuredPrice, { n: LISTING.featured.pricePerMonth })}</p>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-6">
            <Perks items={[b.free1, b.feat1, b.feat2, b.feat3, b.feat4]} />
            <Link href="/register?role=vendor&featured=1" onClick={onClose} className={buttonVariants()}>{b.requestFeatured}</Link>
          </CardContent>
        </Card>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{b.note}</p>
    </Modal>
  );
}

export function BusinessButton({ children, ...props }: Omit<React.ComponentProps<typeof Button>, "onClick" | "type">) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button {...props} type="button" onClick={() => setOpen(true)}>{children}</Button>
      <BusinessModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
