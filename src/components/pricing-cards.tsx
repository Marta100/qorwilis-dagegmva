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
        return (
          <div
            key={id}
            className={cn(
              "flex flex-col rounded-xl border bg-card p-5",
              id === "p100" && "border-gold ring-1 ring-gold",
              current === id && "bg-accent",
            )}
          >
            <h3 className="font-heading text-xl font-semibold">{planLabel(t, id)}</h3>
            <p className="my-3 text-3xl font-semibold text-primary">
              {p.price === 0 ? t.pricing.free : `${p.price}₾`}
            </p>
            <ul className="mb-4 flex-1 space-y-1.5 text-sm">
              <li>✓ {Number.isFinite(p.limit) ? fmt(t.pricing.invitations, { n: p.limit }) : t.pricing.unlimitedInvites}</li>
              <li>✓ {t.pricing.rsvp}</li>
              <li>✓ {t.pricing.kulaba}</li>
              <li>✓ {t.pricing.excel}</li>
              <li className={p.video ? "" : "text-muted-foreground"}>
                {p.video ? `✓ ${t.pricing.video}` : `— ${t.pricing.noVideo}`}
              </li>
            </ul>
            {renderAction?.(id)}
          </div>
        );
      })}
    </div>
  );
}
