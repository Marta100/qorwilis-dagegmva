import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Check, Copy, Hourglass } from "lucide-react";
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
    <div className="space-y-10">
      <Card><CardContent>
        <h2 className="text-2xl font-semibold">{fmt(t.plan.current, { plan: planLabel(t, event.plan) })}</h2>
        <p className="mt-1 text-muted-foreground">
          {Number.isFinite(limit) ? fmt(t.plan.usage, { used: countedAll, limit }) : fmt(t.plan.usageUnlimited, { used: countedAll })}
        </p>
        {Number.isFinite(limit) && (
          <Progress value={Math.min(100, (countedAll / limit) * 100)} aria-label={t.dash.tabs.plan} className={`mt-5 ${countedAll > limit ? "[&_[data-slot=progress-indicator]]:bg-terracotta" : "[&_[data-slot=progress-indicator]]:bg-sage"}`} />
        )}
      </CardContent></Card>

      {req && (
        <Card className="border-2 border-gold bg-amber-soft"><CardContent className="space-y-5">
          <p className="flex items-start gap-2.5 text-xl font-medium"><Hourglass aria-hidden className="mt-1 size-5 shrink-0" /> {fmt(t.plan.requested, { plan: planLabel(t, req.plan) })}</p>
          <div className="rounded-xl bg-card p-6">
            <p className="font-semibold">{t.plan.payTo}</p>
            <p className="mt-1">{PLATFORM_BANK.bank} · {PLATFORM_BANK.holder}</p>
            <p className="break-all font-mono text-lg">{PLATFORM_BANK.iban}</p>
            <p>{fmt(t.plan.amount, { n: PLANS[req.plan].price })}</p>
            <p>{fmt(t.plan.reference, { ref })}</p>
            <CopyButton text={PLATFORM_BANK.iban} label={t.common.copy} icon={<Copy aria-hidden className="size-5" />} toastText={t.common.copied} variant="outline" className="mt-4" />
          </div>
          <div className="max-w-72">
            <PlanRequestButton eventId={eventId} plan={null} label={t.plan.cancelRequest} variant="ghost" />
          </div>
        </CardContent></Card>
      )}

      <PricingCards
        t={t}
        current={event.plan}
        renderAction={(id) =>
          id === event.plan ? (
            <Badge variant="success" className="min-h-12 w-full text-base"><Check aria-hidden className="size-5" />{planLabel(t, id)}</Badge>
          ) : id !== "free" && PLANS[id].price > PLANS[event.plan].price && req?.plan !== id ? (
            <PlanRequestButton eventId={eventId} plan={id} label={t.plan.request} variant={id === "p100" ? "default" : "outline"} />
          ) : null
        }
      />
      <p className="text-center text-sm text-muted-foreground">{t.pricing.payNote}</p>
    </div>
  );
}
