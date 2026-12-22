"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { setExpectedGuests } from "@/app/actions/events";
import { PLANS, PLAN_IDS, type PlanId } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { useToast } from "@/components/toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * "How many guests?" on the host's guest list: saves the estimate on the event (expectedGuests, also used
 * for the "no reply yet" card) and names the smallest plan that fits, with an upgrade link when the current one doesn't.
 */
/** limit: the guest limit in effect (no limit while testing mode unlocks every plan). */
export function PlanPicker({ eventId, value, plan, limit }: { eventId: string; value?: number; plan: PlanId; limit: number }) {
  const { t } = useI18n();
  const toast = useToast();
  const saved = value ? String(value) : "";
  const [n, setN] = useState(saved);
  const [pending, start] = useTransition();
  const guests = Number(n);
  const fit = n && guests > 0 ? PLAN_IDS.find((id) => PLANS[id].limit >= guests) : undefined;
  const fits = guests > 0 && limit >= guests;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await setExpectedGuests(eventId, Math.max(0, Math.round(guests || 0)));
          toast(res.ok ? t.common.saved : t.common.error, res.ok ? "ok" : "error");
        });
      }}
      className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:flex-row sm:items-end md:p-5"
    >
      <label className="flex-1 space-y-1.5">
        <span className="block text-sm font-medium">{t.pricing.howMany}</span>
        <span className="flex gap-2">
          <Input type="number" inputMode="numeric" min={0} value={n} onChange={(e) => setN(e.target.value)} placeholder={t.pricing.example} className="h-11 min-w-0 flex-1 text-lg" />
          <Button type="submit" variant="outline" disabled={pending || n === saved} className="h-11 rounded-full px-5">{t.common.save}</Button>
        </span>
      </label>
      <p aria-live="polite" className="min-h-11 flex-1 text-sm">
        {!fit && <span className="text-muted-foreground">{t.pricing.pickHint}</span>}
        {fit && fits && <span className="text-muted-foreground">{fmt(t.guests.planFits, { plan: t.pricing[plan] })}</span>}
        {fit && !fits && (
          <>
            <b className="text-base">{fmt(t.guests.planFits, { plan: t.pricing[fit] })}</b>{" "}
            <span className="text-primary">{`${PLANS[fit].price} ₾`}</span>
            <span className="block text-muted-foreground">{Number.isFinite(PLANS[fit].limit) ? fmt(t.pricing.guests, { n: PLANS[fit].limit }) : t.pricing.unlimitedGuests}</span>
            <Link href={`/dashboard/${eventId}/plan`} className={buttonVariants({ size: "sm", className: "mt-2 rounded-full" })}>{t.common.upgrade}</Link>
          </>
        )}
      </p>
    </form>
  );
}
