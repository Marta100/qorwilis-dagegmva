import { Check, Copy } from "lucide-react";
import { PLANS, PLATFORM_BANK, planFeatures } from "@/lib/config";
import { loadGuests, loadHostEvent } from "@/lib/host";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { PricingCards, planLabel } from "@/components/pricing-cards";
import { PlanRequestButton } from "@/components/dashboard-actions";
import { CopyButton } from "@/components/copy-button";

export default async function PlanPage({ params }: PageProps<"/dashboard/[eventId]/plan">) {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  const [{ t }, { countedAll }] = await Promise.all([getI18n(), loadGuests(eventId)]);
  const limit = planFeatures(event.plan).limit;
  const ref = `GV-${eventId.slice(-6).toUpperCase()}`;
  const req = event.planRequest;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <h2 className="text-xl font-semibold">{fmt(t.plan.current, { plan: planLabel(t, event.plan) })}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {Number.isFinite(limit) ? fmt(t.plan.usage, { used: countedAll, limit }) : fmt(t.plan.usageUnlimited, { used: countedAll })}
        </p>
        {Number.isFinite(limit) && (
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted">
            <div className={`h-full rounded-full ${countedAll > limit ? "bg-terracotta" : "bg-sage"}`} style={{ width: `${Math.min(100, (countedAll / limit) * 100)}%` }} />
          </div>
        )}
      </section>

      {req && (
        <section className="space-y-3 rounded-2xl border-2 border-gold bg-amber-soft p-5">
          <p className="font-medium">⏳ {fmt(t.plan.requested, { plan: planLabel(t, req.plan) })}</p>
          <div className="rounded-xl bg-card p-4 text-sm">
            <p className="font-semibold">{t.plan.payTo}</p>
            <p className="mt-1">{PLATFORM_BANK.bank} · {PLATFORM_BANK.holder}</p>
            <p className="font-mono text-base">{PLATFORM_BANK.iban}</p>
            <p>{fmt(t.plan.amount, { n: PLANS[req.plan].price })}</p>
            <p>{fmt(t.plan.reference, { ref })}</p>
            <CopyButton text={PLATFORM_BANK.iban} label={t.common.copy} icon={<Copy aria-hidden className="size-4" />} toastText={t.common.copied} variant="outline" className="mt-2 h-9" />
          </div>
          <div className="max-w-56">
            <PlanRequestButton eventId={eventId} plan={null} label={t.plan.cancelRequest} variant="ghost" />
          </div>
        </section>
      )}

      <PricingCards
        t={t}
        current={event.plan}
        renderAction={(id) =>
          id === event.plan ? (
            <p className="rounded-full bg-sage-soft py-2 text-center text-sm font-medium text-sage-ink"><Check aria-hidden className="mr-1 inline size-4 align-[-3px]" />{planLabel(t, id)}</p>
          ) : id !== "free" && PLANS[id].price > PLANS[event.plan].price && req?.plan !== id ? (
            <PlanRequestButton eventId={eventId} plan={id} label={t.plan.request} variant={id === "p100" ? "default" : "outline"} />
          ) : null
        }
      />
      <p className="text-center text-xs text-muted-foreground">{t.pricing.payNote}</p>
    </div>
  );
}
