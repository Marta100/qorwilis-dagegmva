import { fmt, type Dict } from "@/lib/i18n";
import type { GuestStats } from "@/lib/stats";

export function KpiCards({ stats, t }: { stats: GuestStats; t: Dict }) {
  const y = stats.ages.yes;
  const cards = [
    { label: t.kpi.confirmed, value: stats.byStatus.yes, sub: `${t.kpi.people}`, tone: "bg-sage-soft text-sage", icon: "✅" },
    { label: t.kpi.maybe, value: stats.byStatus.maybe, sub: t.kpi.people, tone: "bg-amber-soft text-primary", icon: "🤔" },
    { label: t.kpi.declined, value: stats.byStatus.no, sub: t.kpi.people, tone: "bg-terracotta-soft text-terracotta", icon: "✖" },
    { label: t.kpi.adults, value: stats.adultsYes, sub: fmt(t.kpi.teens, { n: y.teen11 }), tone: "bg-champagne text-primary", icon: "🧑" },
    { label: t.kpi.kids, value: stats.kidsYes, sub: fmt(t.kpi.kidsBreakdown, { a: y.child0_3, b: y.child4_10 }), tone: "bg-sage-soft text-sage", icon: "🧒" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {cards.map((c, i) => (
        <div key={c.label} className={`rounded-2xl border bg-card p-4 shadow-sm ${i === 4 ? "col-span-2 md:col-span-1" : ""}`}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">{c.label}</p>
            <span className={`flex size-7 items-center justify-center rounded-full text-xs ${c.tone}`}>{c.icon}</span>
          </div>
          <p className="mt-2 text-3xl font-semibold">{c.value}</p>
          <p className="text-xs text-muted-foreground">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}
