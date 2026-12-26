import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
    <Card><CardContent className="space-y-8">
      <h2 className="text-2xl font-semibold">{t.budget.title}</h2>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-5">
        {[
          [t.budget.planned, planned, ""],
          [t.budget.spent, spent, "text-primary"],
          [t.budget.left, planned - spent, planned - spent < 0 ? "text-terracotta" : "text-sage"],
        ].map(([label, n, cls]) => (
          <div key={label as string} className="flex items-baseline justify-between gap-3 rounded-2xl bg-muted/60 p-5 sm:block sm:p-6">
            <p className="text-muted-foreground">{label}</p>
            <p className={`whitespace-nowrap text-2xl font-semibold tabular-nums sm:mt-1 sm:text-3xl ${cls}`}>{money(n as number)}</p>
          </div>
        ))}
      </div>
      {/* Phones: each expense is a stacked row with its own labels instead of a sideways-scrolling table. */}
      <div>
        <Table className="max-sm:block">
          <TableHeader className="max-sm:hidden">
            <TableRow>
              <TableHead>{t.budget.item}</TableHead>
              <TableHead className="text-right">{t.budget.planned}</TableHead>
              <TableHead className="text-right">{t.budget.spent}</TableHead>
              <TableHead><span className="sr-only">{t.common.delete}</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="max-sm:block">
            {event.budget.map((b) => (
              <BudgetRow key={b._id} eventId={eventId} item={b}>
                <TableCell className="font-medium max-sm:col-span-3 max-sm:px-0 max-sm:py-1">{b.title}</TableCell>
                <TableCell className="max-sm:px-0 max-sm:py-1"><span className="mb-1 block text-sm text-muted-foreground sm:hidden">{t.budget.planned}</span><BudgetCell key={`p${b.planned}`} eventId={eventId} itemId={b._id} title={b.title} field="planned" value={b.planned} /></TableCell>
                <TableCell className="max-sm:px-0 max-sm:py-1"><span className="mb-1 block text-sm text-muted-foreground sm:hidden">{t.budget.spent}</span><BudgetCell key={`s${b.spent}`} eventId={eventId} itemId={b._id} title={b.title} field="spent" value={b.spent} /></TableCell>
              </BudgetRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <form action={addBudgetItem.bind(null, eventId)} className="flex flex-wrap gap-3">
        <Input name="title" required maxLength={100} placeholder={t.budget.addPlaceholder} aria-label={t.budget.item} className="min-w-48 flex-1 max-sm:basis-full" />
        <Input name="planned" type="number" min={0} placeholder={t.budget.planned} aria-label={t.budget.planned} className="w-40 max-sm:flex-1" />
        <Button type="submit"><Plus aria-hidden className="size-5" /> {t.common.add}</Button>
      </form>
    </CardContent></Card>
  );
}
