"use client";
import { useState } from "react";
import { PLANS, PLAN_IDS } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { Input } from "@/components/ui/input";

/** "How many guests?" → the smallest plan that fits. Saves a 300-guest host from doing the math. */
export function PlanPicker() {
  const { t } = useI18n();
  const [n, setN] = useState("");
  const guests = Number(n);
  const plan = n && guests > 0 ? PLAN_IDS.find((id) => PLANS[id].limit >= guests) : undefined;
  return (
    <div className="mx-auto mb-10 flex max-w-xl flex-col items-center gap-3 rounded-2xl border bg-card p-5 text-center shadow-sm sm:flex-row sm:text-left">
      <label className="flex-1 space-y-1.5">
        <span className="block text-sm font-medium">{t.pricing.howMany}</span>
        <Input type="number" inputMode="numeric" min={1} value={n} onChange={(e) => setN(e.target.value)} placeholder={t.pricing.example} className="h-11 text-lg" />
      </label>
      {/* Ring the matching card below; cards carry data-plan. */}
      {plan && <style>{`[data-plan="${plan}"]{box-shadow:0 0 0 3px var(--sage)}`}</style>}
      <p aria-live="polite" className="min-h-11 flex-1 text-sm sm:pt-6">
        {!plan && <span className="text-muted-foreground">{t.pricing.pickHint}</span>}
        {plan && (
          <>

            {t.pricing.recommend} <b className="text-base">{t.pricing[plan]}</b>{" "}
            <span className="text-primary">{PLANS[plan].price === 0 ? t.pricing.free : `${PLANS[plan].price} ₾`}</span>
            <span className="block text-muted-foreground">{Number.isFinite(PLANS[plan].limit) ? fmt(t.pricing.guests, { n: PLANS[plan].limit }) : t.pricing.unlimitedGuests}</span>
          </>
        )}
      </p>
    </div>
  );
}
