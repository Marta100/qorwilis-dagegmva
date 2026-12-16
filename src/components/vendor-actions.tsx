"use client";
import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { submitReview, toggleFavorite } from "@/app/actions/catalog";
import { toggleEventVendor } from "@/app/actions/events";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { useToast } from "@/components/toast";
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

  if (events.length === 0)
    return (
      <Link href="/dashboard" className={buttonVariants({ className: "h-11 w-full rounded-full" })}>
        ＋ {t.vendor.noEvents}
      </Link>
    );

  const toggle = (id: string) =>
    start(async () => {
      const e = state.find((x) => x.id === id)!;
      const res = await toggleEventVendor(id, vendorId);
      if (!res.ok) return toast(t.common.error, "error");
      setState((s) => s.map((x) => (x.id === id ? { ...x, selected: !x.selected } : x)));
      toast(fmt(e.selected ? t.vendor.removed : t.vendor.added, { event: e.title }));
    });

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
        {anySelected ? `✓ ${t.vendor.addedToEvent}` : `＋ ${t.vendor.addToEvent}`}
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
            "flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition",
            e.selected ? "border-sage bg-sage-soft" : "hover:border-gold",
          )}
        >
          <span className="truncate">{e.title}</span>
          <span className={e.selected ? "text-sage" : "text-primary"}>{e.selected ? "✓" : "＋"}</span>
        </button>
      ))}
    </div>
  );
}

export function FavoriteButton({ vendorId, initial }: { vendorId: string; initial: boolean }) {
  const { t } = useI18n();
  const [fav, setFav] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      className="h-10 w-full rounded-full"
      disabled={pending}
      onClick={() =>
        start(async () => {
          setFav((f) => !f);
          await toggleFavorite(vendorId);
        })
      }
    >
      <span className={fav ? "text-terracotta" : ""}>{fav ? "♥" : "♡"}</span> {fav ? t.vendor.favorited : t.vendor.favorite}
    </Button>
  );
}

export function ReviewForm({ vendorId }: { vendorId: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(submitReview.bind(null, vendorId), undefined);
  const [rating, setRating] = useState(5);
  if (state?.ok) return <p className="rounded-xl bg-sage-soft p-4 text-sm">✓ {t.common.saved}</p>;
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
            className={cn(n <= rating ? "text-gold" : "text-muted-foreground/40")}
          >
            ★
          </button>
        ))}
      </div>
      <Textarea name="text" placeholder={t.vendor.reviewText} maxLength={2000} />
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" disabled={pending}>{t.vendor.submitReview}</Button>
    </form>
  );
}
