import { addBudgetItem } from "@/app/actions/events";
import { loadHostEvent } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { BudgetCell, DeleteBudgetButton } from "@/components/dashboard-actions";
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
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          [t.budget.planned, planned, ""],
          [t.budget.spent, spent, "text-primary"],
          [t.budget.left, planned - spent, planned - spent < 0 ? "text-terracotta" : "text-sage"],
        ].map(([label, n, cls]) => (
          <div key={label as string} className="rounded-xl bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-xl font-semibold ${cls}`}>{money(n as number)}</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr>
              <th className="py-2 font-medium">{t.budget.item}</th>
              <th className="py-2 text-right font-medium">{t.budget.planned}</th>
              <th className="py-2 text-right font-medium">{t.budget.spent}</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y">
            {event.budget.map((b) => (
              <tr key={b._id}>
                <td className="py-2">{b.title}</td>
                <td className="py-2"><div className="flex justify-end"><BudgetCell key={`p${b.planned}`} eventId={eventId} itemId={b._id} field="planned" value={b.planned} /></div></td>
                <td className="py-2"><div className="flex justify-end"><BudgetCell key={`s${b.spent}`} eventId={eventId} itemId={b._id} field="spent" value={b.spent} /></div></td>
                <td className="py-2 text-right"><DeleteBudgetButton eventId={eventId} itemId={b._id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form action={addBudgetItem.bind(null, eventId)} className="flex flex-wrap gap-2">
        <Input name="title" required maxLength={100} placeholder={t.budget.addPlaceholder} className="h-10 min-w-48 flex-1" />
        <Input name="planned" type="number" min={0} placeholder={t.budget.planned} className="h-10 w-32" />
        <Button type="submit" className="h-10 rounded-full px-5">＋ {t.common.add}</Button>
      </form>
    </section>
  );
}
