import { Check, X } from "lucide-react";
import { PLANS, PLAN_IDS, type PlanId } from "@/lib/config";
import { fmt, type Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function planLabel(t: Dict, id: PlanId) {
  return t.pricing[id];
}

/** Features every plan has, shown once. */
export function PlanBasics({ t }: { t: Dict }) {
  return (
    <p className="mb-8 text-center text-sm">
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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {PLAN_IDS.map((id) => {
        const p = PLANS[id];
        const feature = (on: boolean, text: string) => (
          <li className={cn("flex items-start gap-1.5", !on && "text-muted-foreground")}>
            {on ? <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-sage-ink" /> : <X aria-hidden className="mt-0.5 size-4 shrink-0" />} {text}
            {!on && <span className="sr-only"> ({t.pricing.notIncluded})</span>}
          </li>
        );
        return (
          <div
            key={id}
            data-plan={id}
            className={cn(
              "relative flex flex-col rounded-2xl border bg-card p-5 shadow-sm",
              id === "p100" && "border-2 border-gold",
              current === id && "ring-2 ring-sage",
            )}
          >
            {id === "p100" && (
              <span className="absolute -top-3 left-5 rounded-full bg-gold px-3 py-0.5 text-xs font-semibold text-gold-foreground">{t.pricing.popular}</span>
            )}
            <h2 className="font-heading text-xl font-semibold">{planLabel(t, id)}</h2>
            <p className="my-2 text-3xl font-semibold text-primary">{p.price} ₾</p>
            <p className="mb-3 text-lg font-medium">{Number.isFinite(p.limit) ? fmt(t.pricing.guests, { n: p.limit }) : t.pricing.unlimitedGuests}</p>
            {/* Shared features are listed once above the cards; each card shows only what differs. */}
            <ul className="mb-4 flex-1 space-y-1.5 border-t pt-3 text-sm">
              {feature(p.pro, t.pricing.fAlbum)}
              {feature(p.pro, t.pricing.fVideo)}
              {feature(p.pro, t.pricing.fReminders)}
            </ul>
            {renderAction?.(id)}
          </div>
        );
      })}
    </div>
  );
}
