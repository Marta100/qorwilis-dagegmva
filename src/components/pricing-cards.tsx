import { Check, X } from "lucide-react";
import { PLANS, PLAN_IDS, type PlanId } from "@/lib/config";
import { fmt, type Dict } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function planLabel(t: Dict, id: PlanId) {
  return t.pricing[id];
}

/** Features every plan has, shown once. */
export function PlanBasics({ t }: { t: Dict }) {
  return (
    <p className="mb-12 text-center">
      <span className="font-medium">{t.pricing.allPlans}</span> {t.pricing.fRsvp} · {t.pricing.fFund} · {t.pricing.fCalc}
    </p>
  );
}

export function PricingCards({
  t,
  current,
  renderAction,
}: {
  t: Dict;
  current?: PlanId;
  renderAction?: (id: PlanId) => React.ReactNode;
}) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {PLAN_IDS.map((id) => {
        const p = PLANS[id];
        const feature = (on: boolean, text: string) => (
          <li className={cn("flex items-start gap-2.5", !on && "text-muted-foreground")}>
            {on ? <Check aria-hidden className="mt-1 size-5 shrink-0 text-sage-ink" /> : <X aria-hidden className="mt-1 size-5 shrink-0" />} {text}
            {!on && <span className="sr-only"> ({t.pricing.notIncluded})</span>}
          </li>
        );
        return (
          <Card
            key={id}
            data-plan={id}
            className={cn(
              "relative",
              id === "p100" && "border-2 border-gold",
              current === id && "ring-2 ring-sage",
            )}
          >
            {id === "p100" && (
              <Badge variant="gold" className="absolute -top-4 left-6">{t.pricing.popular}</Badge>
            )}
            <CardHeader>
              <h2 className="font-heading text-2xl font-semibold">{planLabel(t, id)}</h2>
              <p className="text-4xl font-semibold text-primary">{p.price} ₾</p>
              <p className="text-xl font-medium">{Number.isFinite(p.limit) ? fmt(t.pricing.guests, { n: p.limit }) : t.pricing.unlimitedGuests}</p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-7">
            {/* Shared features are listed once above the cards; each card shows only what differs. */}
            <ul className="flex-1 space-y-3 border-t pt-5">
              {feature(p.pro, t.pricing.fAlbum)}
              {feature(p.pro, t.pricing.fVideo)}
              {feature(p.pro, t.pricing.fReminders)}
            </ul>
            {renderAction?.(id)}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
