"use client";
import { Card, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Check, Heart, Plus, Star } from "lucide-react";
import { useState, useTransition } from "react";
import Link from "next/link";
import { submitReview, toggleFavorite } from "@/app/actions/catalog";
import { toggleEventVendor } from "@/app/actions/events";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { succeeded, useToast, useUndoable } from "@/components/toast";
import { keepValues, useFormAction } from "@/components/form-action";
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
      <Link href="/dashboard" className={buttonVariants({ className: "w-full" })}>
        <Plus aria-hidden className="size-5" /> {t.vendor.noEvents}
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
      if (!(await succeeded(toggleEventVendor(id, vendorId)))) return toast(t.common.error, "error");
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
        className="w-full rounded-full"
        onClick={() => toggle(state[0].id)}
      >
        {anySelected ? <><Check aria-hidden className="size-5" /> {t.vendor.addedToEvent}</> : <><Plus aria-hidden className="size-5" /> {t.vendor.addToEvent}</>}
      </Button>
    );

  return (
    <div className="space-y-3">
      <p className="font-medium">{t.vendor.addToEvent}</p>
      {state.map((e) => (
        <Button
          key={e.id}
          type="button"
          variant="outline"
          aria-pressed={e.selected}
          disabled={pending}
          onClick={() => {
            setOpen(true);
            toggle(e.id);
          }}
          className={cn(
            "w-full justify-between rounded-xl px-4 text-left",
            e.selected ? "border-sage bg-sage-soft" : "hover:border-gold",
          )}
        >
          <span className="truncate">{e.title}</span>
          {e.selected ? <Check aria-hidden className="size-5 text-sage-ink" /> : <Plus aria-hidden className="size-5 text-primary" />}
        </Button>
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
      className="w-full rounded-full"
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
      <Heart aria-hidden className={cn(fav && "fill-terracotta text-terracotta")} /> {fav ? t.vendor.favorited : t.vendor.favorite}
    </Button>
  );
}

export function ReviewForm({ vendorId }: { vendorId: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useFormAction(submitReview.bind(null, vendorId));
  const [rating, setRating] = useState(0);
  if (state?.ok) return <Alert variant="success" role="status"><Check aria-hidden className="size-5" /> {t.common.saved}</Alert>;
  return (
    <Card><CardContent><form onSubmit={keepValues(action)} className="space-y-5">
      <p className="text-xl font-semibold">{t.vendor.writeReview}</p>
      <Input type="hidden" name="rating" value={rating} />
      <ToggleGroup value={rating ? [String(rating)] : []} onValueChange={([v]) => v && setRating(Number(v))} aria-label={t.vendor.rating} spacing={1}>
        {[1, 2, 3, 4, 5].map((n) => (
          <ToggleGroupItem key={n} value={String(n)} aria-label={String(n)} className="size-12 min-w-0 p-0 hover:bg-champagne aria-pressed:bg-transparent">
            <Star aria-hidden className={cn("size-8", n <= rating ? "fill-gold text-gold" : "text-muted-foreground/60")} />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Textarea name="text" placeholder={t.vendor.reviewText} aria-label={t.vendor.reviewText} maxLength={2000} />
      <FieldError>{state?.error}</FieldError>
      <Button type="submit" disabled={pending || rating === 0}>{t.vendor.submitReview}</Button>
    </form></CardContent></Card>
  );
}
