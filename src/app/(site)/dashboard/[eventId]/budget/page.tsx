import { Plus } from "lucide-react";
import { addBudgetItem } from "@/app/actions/events";
import { loadHostEvent } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { BudgetCell, BudgetRow } from "@/components/dashboard-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default async function BudgetPage({ params }: PageProps<"/dashboard/[eventId]/budget">) {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  const { t } = await getI18n();
  const planned = event.budget.reduce((n, b) => n + b.planned, 0);
  const spent = event.budget.reduce((n, b) => n + b.spent, 0);
  const money = (n: number) => `${n.toLocaleString("en-US")} ₾`;

  return (
    <section className="space-y-5 rounded-2xl border bg-card p-5 shadow-sm">
      <h2 className="text-xl font-semibold">{t.budget.title}</h2>
      <div className="grid gap-2 sm:grid-cols-3 sm:gap-3 sm:text-center">
        {[
          [t.budget.planned, planned, ""],
          [t.budget.spent, spent, "text-primary"],
          [t.budget.left, planned - spent, planned - spent < 0 ? "text-terracotta" : "text-sage"],
        ].map(([label, n, cls]) => (
          <div key={label as string} className="flex items-baseline justify-between gap-3 rounded-xl bg-muted/50 p-3 sm:block">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`whitespace-nowrap text-xl font-semibold tabular-nums ${cls}`}>{money(n as number)}</p>
          </div>
        ))}
      </div>
      {/* Phones: each expense is a stacked row with its own labels instead of a sideways-scrolling table. */}
      <div className="sm:overflow-x-auto">
        <table className="w-full text-sm max-sm:block sm:min-w-[28rem]">
          <thead className="text-left text-xs text-muted-foreground max-sm:hidden">
            <tr>
              <th className="py-2 font-medium">{t.budget.item}</th>
              <th className="py-2 text-right font-medium">{t.budget.planned}</th>
              <th className="py-2 text-right font-medium">{t.budget.spent}</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y max-sm:block">
            {event.budget.map((b) => (
              <BudgetRow key={b._id} eventId={eventId} item={b}>
                <td className="py-2 font-medium max-sm:col-span-3 max-sm:pb-0 sm:font-normal">{b.title}</td>
                <td className="py-2"><span className="mb-1 block text-xs text-muted-foreground sm:hidden">{t.budget.planned}</span><BudgetCell key={`p${b.planned}`} eventId={eventId} itemId={b._id} title={b.title} field="planned" value={b.planned} /></td>
                <td className="py-2"><span className="mb-1 block text-xs text-muted-foreground sm:hidden">{t.budget.spent}</span><BudgetCell key={`s${b.spent}`} eventId={eventId} itemId={b._id} title={b.title} field="spent" value={b.spent} /></td>
              </BudgetRow>
            ))}
          </tbody>
        </table>
      </div>
      <form action={addBudgetItem.bind(null, eventId)} className="flex flex-wrap gap-2">
        <Input name="title" required maxLength={100} placeholder={t.budget.addPlaceholder} aria-label={t.budget.item} className="h-11 min-w-48 flex-1" />
        <Input name="planned" type="number" min={0} placeholder={t.budget.planned} aria-label={t.budget.planned} className="h-11 w-32" />
        <Button type="submit" className="h-11 rounded-full px-5"><Plus aria-hidden className="size-4" /> {t.common.add}</Button>
      </form>
    </section>
  );
}
