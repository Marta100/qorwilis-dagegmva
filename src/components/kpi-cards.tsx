import { Baby, Check, Hourglass, User, X } from "lucide-react";
import { fmt, type Dict } from "@/lib/i18n";
import type { GuestStats } from "@/lib/stats";

/** corporate: employees only, so just confirmed / declined (no adults, teens or children). */
export function KpiCards({ stats, t, wedding, eventId, expected, corporate }: { stats: GuestStats; t: Dict; wedding?: boolean; eventId?: string; expected?: number; corporate?: boolean }) {
  // Weddings, christenings and engagements use the under 6 / 6-10 age groups.
  const under6Ages = wedding || stats.under6Rule;
  const y = stats.ages.yes;
  // With an invited count, pending = invited minus everyone who answered; without it, only guests the host listed as pending.
  const pending = expected ? Math.max(0, expected - stats.byStatus.yes - stats.byStatus.no) : stats.byStatus.pending;
  const cards: { label: string; value: number; sub: string; tone: string; icon: typeof Check; extra?: React.ReactNode }[] = corporate ? [
    { label: t.kpi.confirmed, value: stats.byStatus.yes, sub: t.kpi.employees, tone: "bg-sage-soft text-sage-ink", icon: Check },
    { label: t.kpi.declined, value: stats.byStatus.no, sub: t.kpi.employees, tone: "bg-terracotta-soft text-terracotta", icon: X },
  ] : [
    { label: t.kpi.confirmed, value: stats.byStatus.yes, sub: `${t.kpi.people}`, tone: "bg-sage-soft text-sage-ink", icon: Check },
    { label: t.kpi.declined, value: stats.byStatus.no, sub: t.kpi.people, tone: "bg-terracotta-soft text-terracotta", icon: X },
    ...(wedding && eventId
      ? [{ label: t.kpi.pending, value: pending, sub: expected ? fmt(t.kpi.pendingOf, { n: expected }) : stats.byStatus.pending ? t.kpi.pendingListed : t.kpi.invitedHint,
          tone: "bg-amber-soft text-foreground", icon: Hourglass }]
      : []),
    { label: t.kpi.adults, value: stats.adultsYes, sub: fmt(t.kpi.teens, { n: y.teen11 }), tone: "bg-champagne text-primary", icon: User },
    { label: t.kpi.kids, value: stats.kidsYes, sub: under6Ages ? fmt(t.kpi.kidsBreakdownWedding, { a: y.under6 + y.child0_3, b: y.child6_10 + y.child4_10 }) : fmt(t.kpi.kidsBreakdown, { a: y.child0_3, b: y.child4_10 }), tone: "bg-sage-soft text-sage-ink", icon: Baby },
  ];
  return (
    <div className={wedding && eventId ? "grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5" : corporate ? "grid grid-cols-2 gap-3" : "grid grid-cols-2 gap-3 md:grid-cols-4"}>
      {cards.map((c) => (
        <div key={c.label} className="rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-muted-foreground">{c.label}</p>
            <span className={`flex size-7 items-center justify-center rounded-full ${c.tone}`}><c.icon aria-hidden className="size-4" /></span>
          </div>
          <p className="mt-2 text-3xl font-semibold">{c.value}</p>
          <p className="text-sm text-muted-foreground">{c.sub}</p>
          {c.extra}
        </div>
      ))}
    </div>
  );
}
