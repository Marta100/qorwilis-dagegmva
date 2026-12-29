"use client";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

/** New records per day, one column a day. `days`: oldest first, `day` as "28.12". */
export function DailyChart({ days, label, unit }: { days: { day: string; n: number }[]; label: string; unit: string }) {
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <p className="sr-only">{days.filter((d) => d.n).map((d) => `${d.day}: ${d.n}`).join(", ")}</p>
      <ChartContainer config={{ n: { label: unit, color: "var(--primary)" } }} className="mt-2 aspect-auto h-36 w-full">
        <BarChart data={days} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis allowDecimals={false} tickCount={3} tickLine={false} axisLine={false} width={28} />
          <ChartTooltip content={<ChartTooltipContent hideIndicator />} />
          <Bar dataKey="n" fill="var(--color-n)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </div>
  );
}
