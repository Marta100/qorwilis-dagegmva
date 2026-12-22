"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { LISTING } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { Modal } from "@/components/ui/modal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "ბიზნესისთვის / განათავსე მომსახურება": free basic listing vs paid featured placement. */
export function BusinessButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const b = t.business;
  return (
    <>
      <button type="button" className={cn("whitespace-nowrap", className)} onClick={() => setOpen(true)}>
        {children}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={b.title} className="w-[min(100%-2rem,48rem)]">
        <p className="mb-5 text-sm text-muted-foreground">{b.subtitle}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col rounded-2xl border bg-background p-5">
            <h3 className="text-lg font-semibold">{b.freeTitle}</h3>
            <p className="mt-2 text-3xl font-semibold text-sage">{b.freePrice}</p>
            <p className="mb-3 mt-1 text-xs text-muted-foreground">
              {fmt(b.freeNote, { n: LISTING.free.freeSlots, price: LISTING.free.pricePerMonth })} {b.freeNoteAdjust}
            </p>
            <ul className="mb-5 flex-1 space-y-1.5 text-sm">
              {[b.free1, b.free2, b.free3, b.free4].map((x) => <li key={x} className="flex items-start gap-1.5"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-sage-ink" /> {x}</li>)}
            </ul>
            <Link href="/register?role=vendor" onClick={() => setOpen(false)} className={buttonVariants({ variant: "outline", className: "h-10" })}>
              {b.startFree}
            </Link>
          </div>
          <div className="relative flex flex-col rounded-2xl border-2 border-gold bg-gradient-to-b from-champagne/70 to-card p-5">
            <span className="absolute -top-3 right-4 rounded-full border border-gold bg-card px-3 py-0.5 text-xs font-semibold text-foreground">{t.catalog.featured}</span>
            <h3 className="text-lg font-semibold">{b.featuredTitle}</h3>
            <p className="my-2 text-3xl font-semibold text-primary">{fmt(b.featuredPrice, { n: LISTING.featured.pricePerMonth })}</p>
            <ul className="mb-5 flex-1 space-y-1.5 text-sm">
              {[b.free1, b.feat1, b.feat2, b.feat3, b.feat4].map((x) => <li key={x} className="flex items-start gap-1.5"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-sage-ink" /> {x}</li>)}
            </ul>
            <Link href="/register?role=vendor&featured=1" onClick={() => setOpen(false)} className={buttonVariants({ className: "h-10" })}>
              {b.requestFeatured}
            </Link>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">{b.note}</p>
      </Modal>
    </>
  );
}
