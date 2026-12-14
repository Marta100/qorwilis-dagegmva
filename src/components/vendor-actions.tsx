"use client";
import { useActionState, useState, useTransition } from "react";
import { submitReview, toggleFavorite } from "@/app/actions/catalog";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function FavoriteButton({ vendorId, initial }: { vendorId: string; initial: boolean }) {
  const { t } = useI18n();
  const [fav, setFav] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      className="h-10"
      disabled={pending}
      onClick={() =>
        start(async () => {
          setFav((f) => !f);
          await toggleFavorite(vendorId);
        })
      }
    >
      {fav ? `♥ ${t.vendor.favorited}` : `♡ ${t.vendor.favorite}`}
    </Button>
  );
}

export function ReviewForm({ vendorId }: { vendorId: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(submitReview.bind(null, vendorId), undefined);
  const [rating, setRating] = useState(5);
  if (state?.ok) return <p className="rounded-lg bg-accent p-4 text-sm">✓ {t.common.saved}</p>;
  return (
    <form action={action} className="space-y-3 rounded-xl border bg-card p-4">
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
