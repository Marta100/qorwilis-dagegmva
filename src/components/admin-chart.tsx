"use client";
import Link from "next/link";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

/** A tile's small trend line; the numbers are beside it, so it is only a picture. */
export function Spark({ values }: { values: number[] }) {
  const top = Math.max(1, ...values);
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${26 - (v / top) * 22}`).join(" ");
  return (
    <svg aria-hidden viewBox="0 0 100 28" preserveAspectRatio="none" className="h-9 w-full pt-2">
      <polygon points={`0,28 ${points} 100,28`} fill="currentColor" opacity="0.18" />
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/** New events and replies per day. `days`: oldest first, `day` as "28.12". */
export function Trend({ days, labels }: { days: { day: string; events: number; rsvps: number }[]; labels: { events: string; rsvps: string } }) {
  const config = { rsvps: { label: labels.rsvps, color: "#257de0" }, events: { label: labels.events, color: "#008a17" } };
  return (
    <>
      <ul className="mb-2 flex flex-wrap gap-x-5 text-sm">
        {Object.entries(config).map(([k, c]) => <li key={k} className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-full" style={{ background: c.color }} />{c.label}</li>)}
      </ul>
      <p className="sr-only">{days.filter((d) => d.events || d.rsvps).map((d) => `${d.day}: ${labels.events} ${d.events}, ${labels.rsvps} ${d.rsvps}`).join("; ")}</p>
      <ChartContainer config={config} className="aspect-auto h-56 w-full">
        <AreaChart data={days} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis allowDecimals={false} tickCount={4} tickLine={false} axisLine={false} width={28} />
          <ChartTooltip content={<ChartTooltipContent />} />
          {(["rsvps", "events"] as const).map((k) => (
            <Area key={k} dataKey={k} type="monotone" stroke={`var(--color-${k})`} fill={`var(--color-${k})`} fillOpacity={0.12} strokeWidth={2} dot={{ r: 3, fill: "var(--card)", fillOpacity: 1 }} isAnimationActive={false} />
          ))}
        </AreaChart>
      </ChartContainer>
    </>
  );
}

/** In a fixed order, so a kind keeps its colour. Checked for colour-blind readers on white. */
const SLICES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17"];

/** Shares of a whole; the list beside it carries every name and number. */
export function Donut({ items, total, label }: { items: { key: string; label: string; n: number; href?: string }[]; total: number; label: string }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      <div aria-hidden className="relative">
        <ChartContainer config={Object.fromEntries(items.map((x) => [x.key, { label: x.label }]))} initialDimension={{ width: 176, height: 176 }} className="aspect-square h-44">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
            <Pie data={items} dataKey="n" nameKey="key" innerRadius="62%" outerRadius="100%" stroke="var(--card)" strokeWidth={2} isAnimationActive={false}>
              {items.map((x, i) => <Cell key={x.key} fill={SLICES[i % SLICES.length]} />)}
            </Pie>
          </PieChart>
        </ChartContainer>
        <p className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-sm text-muted-foreground"><b className="text-2xl text-foreground tabular-nums">{total}</b>{label}</p>
      </div>
      <ul className="min-w-52 flex-1">
        {items.map((x, i) => {
          const row = <><span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: SLICES[i % SLICES.length] }} /><span className="flex-1">{x.label}</span><b className="tabular-nums">{x.n}</b><span className="w-12 text-right text-muted-foreground tabular-nums">{total ? Math.round((x.n / total) * 100) : 0}%</span></>;
          return <li key={x.key}>{x.href ? <Link href={x.href} aria-label={`${x.label}: ${x.n}`} className="flex items-center gap-2 py-1.5 hover:underline">{row}</Link> : <p className="flex items-center gap-2 py-1.5">{row}</p>}</li>;
        })}
      </ul>
    </div>
  );
}

/** One column a month, oldest first. */
export function MonthBars({ months, unit }: { months: { month: string; n: number }[]; unit: string }) {
  return (
    <>
      <p className="sr-only">{months.map((m) => `${m.month}: ${m.n}`).join(", ")}</p>
      <ChartContainer config={{ n: { label: unit, color: "#008a17" } }} className="aspect-auto h-60 w-full">
        <BarChart data={months} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tickCount={4} tickLine={false} axisLine={false} width={28} />
          <ChartTooltip content={<ChartTooltipContent hideIndicator />} />
          <Bar dataKey="n" fill="var(--color-n)" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </>
  );
}
