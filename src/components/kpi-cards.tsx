import { Baby, Check, User, X } from "lucide-react";
import { fmt, type Dict } from "@/lib/i18n";
import type { GuestStats } from "@/lib/stats";

export function KpiCards({ stats, t, wedding }: { stats: GuestStats; t: Dict; wedding?: boolean }) {
  const y = stats.ages.yes;
  const cards = [
    { label: t.kpi.confirmed, value: stats.byStatus.yes, sub: `${t.kpi.people}`, tone: "bg-sage-soft text-sage-ink", icon: Check },
    { label: t.kpi.declined, value: stats.byStatus.no, sub: t.kpi.people, tone: "bg-terracotta-soft text-terracotta", icon: X },
    { label: t.kpi.adults, value: stats.adultsYes, sub: fmt(t.kpi.teens, { n: y.teen11 }), tone: "bg-champagne text-primary", icon: User },
    { label: t.kpi.kids, value: stats.kidsYes, sub: wedding ? fmt(t.kpi.kidsBreakdownWedding, { a: y.under6, b: y.child6_10 }) : fmt(t.kpi.kidsBreakdown, { a: y.child0_3, b: y.child4_10 }), tone: "bg-sage-soft text-sage-ink", icon: Baby },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-muted-foreground">{c.label}</p>
            <span className={`flex size-7 items-center justify-center rounded-full ${c.tone}`}><c.icon aria-hidden className="size-4" /></span>
          </div>
          <p className="mt-2 text-3xl font-semibold">{c.value}</p>
          <p className="text-sm text-muted-foreground">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}
