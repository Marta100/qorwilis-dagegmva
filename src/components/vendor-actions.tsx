"use client";
import { Check, Heart, Plus } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { submitReview, toggleFavorite } from "@/app/actions/catalog";
import { toggleEventVendor } from "@/app/actions/events";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { succeeded, useToast, useUndoable } from "@/components/toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** "დაამატე ჩემს ღონისძიებაში": adds the vendor to one of the host's events (selected services). */
export function AddToEvent({ vendorId, events }: { vendorId: string; events: { id: string; title: string; selected: boolean }[] }) {
  const { t } = useI18n();
  const toast = useToast();
  const [state, setState] = useState(events);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const undoable = useUndoable();

  if (events.length === 0)
    return (
      <Link href="/dashboard" className={buttonVariants({ className: "h-11 w-full rounded-full" })}>
        <Plus aria-hidden className="size-4" /> {t.vendor.noEvents}
      </Link>
    );

  const setSelected = (id: string, selected: boolean) => setState((s) => s.map((x) => (x.id === id ? { ...x, selected } : x)));
  const toggle = (id: string) => {
    const e = state.find((x) => x.id === id)!;
    if (e.selected) {
      setSelected(id, false);
      return undoable({
        text: fmt(t.vendor.removed, { event: e.title }),
        commit: () => succeeded(toggleEventVendor(id, vendorId)),
        restore: () => setSelected(id, true),
      });
    }
    start(async () => {
      const res = await toggleEventVendor(id, vendorId);
      if (!res.ok) return toast(t.common.error, "error");
      setSelected(id, true);
      toast(fmt(t.vendor.added, { event: e.title }));
    });
  };

  const anySelected = state.some((e) => e.selected);
  if (state.length === 1 && !open)
    return (
      <Button
        type="button"
        disabled={pending}
        variant={anySelected ? "outline" : "default"}
        className="h-11 w-full rounded-full"
        onClick={() => toggle(state[0].id)}
      >
        {anySelected ? <><Check aria-hidden className="size-4" /> {t.vendor.addedToEvent}</> : <><Plus aria-hidden className="size-4" /> {t.vendor.addToEvent}</>}
      </Button>
    );

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{t.vendor.addToEvent}</p>
      {state.map((e) => (
        <button
          key={e.id}
          type="button"
          disabled={pending}
          onClick={() => {
            setOpen(true);
            toggle(e.id);
          }}
          className={cn(
            "flex w-full items-center justify-between gap-2 flex min-h-11 rounded-xl border px-3 py-2.5 text-left text-sm transition",
            e.selected ? "border-sage bg-sage-soft" : "hover:border-gold",
          )}
        >
          <span className="truncate">{e.title}</span>
          {e.selected ? <Check aria-hidden className="size-4 text-sage-ink" /> : <Plus aria-hidden className="size-4 text-primary" />}
        </button>
      ))}
    </div>
  );
}

export function FavoriteButton({ vendorId, initial }: { vendorId: string; initial: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const [fav, setFav] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full rounded-full"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const was = fav;
          setFav(!was);
          if (!(await succeeded(toggleFavorite(vendorId)))) {
            setFav(was);
            toast(t.common.error, "error");
          }
        })
      }
    >
      <Heart aria-hidden className={cn("size-4", fav && "fill-terracotta text-terracotta")} /> {fav ? t.vendor.favorited : t.vendor.favorite}
    </Button>
  );
}

export function ReviewForm({ vendorId }: { vendorId: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(submitReview.bind(null, vendorId), undefined);
  const [rating, setRating] = useState(0);
  if (state?.ok) return <p className="flex items-center gap-1.5 rounded-xl bg-sage-soft p-4 text-sm text-sage-ink"><Check aria-hidden className="size-4" /> {t.common.saved}</p>;
  return (
    <form action={action} className="space-y-3 rounded-2xl border bg-card p-4">
      <p className="font-medium">{t.vendor.writeReview}</p>
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1 text-2xl" role="radiogroup" aria-label={t.vendor.rating}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={String(n)}
            onClick={() => setRating(n)}
            className={cn("size-11", n <= rating ? "text-gold" : "text-muted-foreground/40")}
          >
            ★
          </button>
        ))}
      </div>
      <Textarea name="text" placeholder={t.vendor.reviewText} aria-label={t.vendor.reviewText} maxLength={2000} />
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" disabled={pending || rating === 0} className="h-11 rounded-full px-6">{t.vendor.submitReview}</Button>
    </form>
  );
}
