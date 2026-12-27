"use client";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import Link from "next/link";
import { useState, useTransition } from "react";
import { setExpectedGuests } from "@/app/actions/events";
import { PLANS, PLAN_IDS, type PlanId } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { succeeded, useToast } from "@/components/toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * "How many guests?" on the host's guest list: saves the estimate on the event (expectedGuests, also used
 * for the "no reply yet" card) and names the smallest plan that fits, with an upgrade link when the current one doesn't.
 */
export function PlanPicker({ eventId, value, plan }: { eventId: string; value?: number; plan: PlanId }) {
  const { t } = useI18n();
  const toast = useToast();
  const saved = value ? String(value) : "";
  const [n, setN] = useState(saved);
  const [pending, start] = useTransition();
  const guests = Number(n);
  const fit = n && guests > 0 ? PLAN_IDS.find((id) => PLANS[id].limit >= guests) : undefined;
  // The plan's own limit: testing mode lifts limits, but the price for this many guests stays the same.
  const fits = guests > 0 && PLANS[plan].limit >= guests;
  return (
    <Card><CardContent><form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const ok = await succeeded(setExpectedGuests(eventId, Math.max(0, Math.round(guests || 0))));
          toast(ok ? t.common.saved : t.common.error, ok ? "ok" : "error");
        });
      }}
      className="grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-10"
    >
      <Field>
        <FieldLabel htmlFor="expected-guests">{t.pricing.howMany}</FieldLabel>
        <span className="flex gap-3">
          <Input id="expected-guests" type="number" inputMode="numeric" min={0} value={n} onChange={(e) => setN(e.target.value)} placeholder={t.pricing.example} className="min-w-0 flex-1" />
          <Button type="submit" variant="outline" disabled={pending || n === saved}>{t.common.save}</Button>
        </span>
      </Field>
      <p aria-live="polite" className="min-h-12">
        {!fit && <span className="text-muted-foreground">{t.pricing.pickHint}</span>}
        {fit && fits && <span className="text-muted-foreground">{fmt(t.guests.planFits, { plan: t.pricing[plan] })}</span>}
        {fit && !fits && (
          <>
            <b>{fmt(t.guests.planFits, { plan: t.pricing[fit] })}</b>{" "}
            <span className="text-primary">{`${PLANS[fit].price} ₾`}</span>
            <span className="block text-muted-foreground">{Number.isFinite(PLANS[fit].limit) ? fmt(t.pricing.guests, { n: PLANS[fit].limit }) : t.pricing.unlimitedGuests}</span>
            <Link href={`/dashboard/${eventId}/plan`} className={buttonVariants({ size: "sm", className: "mt-3" })}>{t.common.upgrade}</Link>
          </>
        )}
      </p>
    </form></CardContent></Card>
  );
}
