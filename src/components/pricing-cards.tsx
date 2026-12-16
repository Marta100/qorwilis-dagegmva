import { PLANS, PLAN_IDS, type PlanId } from "@/lib/config";
import { fmt, type Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function planLabel(t: Dict, id: PlanId) {
  return t.pricing[id];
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
          <li className={on ? "" : "text-muted-foreground/70 line-through"}>{on ? "✓" : "—"} {text}</li>
        );
        return (
          <div
            key={id}
            className={cn(
              "relative flex flex-col rounded-2xl border bg-card p-5 shadow-sm",
              id === "p100" && "border-2 border-gold",
              current === id && "ring-2 ring-sage",
            )}
          >
            {id === "p100" && (
              <span className="absolute -top-3 left-5 rounded-full bg-gold px-3 py-0.5 text-xs font-semibold text-white">{t.pricing.popular}</span>
            )}
            <h3 className="font-heading text-xl font-semibold">{planLabel(t, id)}</h3>
            <p className="my-3 text-3xl font-semibold text-primary">{p.price === 0 ? t.pricing.free : `${p.price} ₾`}</p>
            <ul className="mb-4 flex-1 space-y-1.5 text-sm">
              <li className="font-medium">✓ {Number.isFinite(p.limit) ? fmt(t.pricing.guests, { n: p.limit }) : t.pricing.unlimitedGuests}</li>
              {feature(true, t.pricing.fRsvp)}
              {feature(true, t.pricing.fFund)}
              {feature(true, t.pricing.fCalc)}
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
