import { requireRole } from "@/lib/auth";
import { PLANS, PLATFORM_BANK } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { getMyWedding, planRef } from "@/lib/wedding";
import { cancelPlanRequest, requestPlan } from "@/app/actions/wedding";
import { PricingCards, planLabel } from "@/components/pricing-cards";
import { CopyButton } from "@/components/invitation-parts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function PlanPage() {
  const s = await requireRole("couple");
  const [{ t }, w] = await Promise.all([getI18n(), getMyWedding(s.userId)]);
  const req = w.planRequest?.plan;
  const ref = planRef(w._id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">{t.plan.title}</h1>
        <p className="mt-1 text-muted-foreground">{fmt(t.plan.current, { plan: planLabel(t, w.plan) })}</p>
      </div>

      {req && (
        <div className="space-y-3 rounded-xl border border-gold bg-accent p-5">
          <h2 className="text-xl font-semibold">{t.plan.howToPay} — {planLabel(t, req)}</h2>
          <p>{fmt(t.plan.payText, { price: PLANS[req].price })}</p>
          <div className="space-y-1 rounded-lg bg-background p-3 text-sm">
            <p className="flex flex-wrap items-center gap-2 font-mono text-base">
              {PLATFORM_BANK.iban} <CopyButton text={PLATFORM_BANK.iban} />
            </p>
            <p>{PLATFORM_BANK.holder} · {PLATFORM_BANK.bank}</p>
          </div>
          <p>
            {t.plan.reference} <span className="font-mono font-semibold">{ref}</span>
          </p>
          <p className="text-sm text-muted-foreground">{t.plan.afterPay}</p>
          <form action={cancelPlanRequest}>
            <Button variant="ghost" size="sm">{t.plan.cancelRequest}</Button>
          </form>
        </div>
      )}

      <PricingCards
        t={t}
        current={w.plan}
        renderAction={(id) =>
          id === w.plan ? (
            <Badge className="self-start">{t.plan.currentBadge}</Badge>
          ) : id === req ? (
            <Badge variant="secondary" className="self-start whitespace-normal">{t.plan.requested}</Badge>
          ) : PLANS[id].limit > PLANS[w.plan].limit ? (
            <form action={requestPlan}>
              <input type="hidden" name="plan" value={id} />
              <Button className="w-full">{t.plan.choose}</Button>
            </form>
          ) : null
        }
      />
    </div>
  );
}
