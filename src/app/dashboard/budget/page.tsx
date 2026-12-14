import { requireRole } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { getMyWedding } from "@/lib/wedding";
import { addBudgetItem, deleteBudgetItem, updateBudgetItem } from "@/app/actions/wedding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default async function BudgetPage() {
  const s = await requireRole("couple");
  const [{ t }, w] = await Promise.all([getI18n(), getMyWedding(s.userId)]);
  const planned = w.budget.reduce((n, b) => n + b.planned, 0);
  const spent = w.budget.reduce((n, b) => n + b.spent, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">{t.budget.title}</h1>
      <div className="grid grid-cols-3 gap-3">
        {[
          [t.budget.planned, planned],
          [t.budget.spent, spent],
          [t.budget.remaining, planned - spent],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`font-heading text-2xl font-semibold ${Number(value) < 0 ? "text-destructive" : ""}`}>
              {Number(value).toLocaleString()}₾
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-2 rounded-xl border bg-card p-4">
        <div className="hidden grid-cols-[1fr_120px_120px_auto_auto] gap-2 px-1 text-xs text-muted-foreground sm:grid">
          <span>{t.budget.item}</span>
          <span>{t.budget.planned}</span>
          <span>{t.budget.spent}</span>
        </div>
        {w.budget.length === 0 && <p className="text-sm text-muted-foreground">{t.budget.empty}</p>}
        {w.budget.map((b) => (
          <div key={b._id} className="grid items-center gap-2 border-t pt-2 sm:grid-cols-[1fr_auto] sm:border-0 sm:pt-0">
            <form action={updateBudgetItem} className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_120px_120px_auto]">
              <input type="hidden" name="id" value={b._id} />
              <span className="col-span-2 text-sm font-medium sm:col-span-1">{b.title}</span>
              <Input name="planned" type="number" min={0} defaultValue={b.planned} aria-label={t.budget.planned} />
              <Input name="spent" type="number" min={0} defaultValue={b.spent} aria-label={t.budget.spent} />
              <Button type="submit" size="sm" variant="outline">{t.common.save}</Button>
            </form>
            <form action={deleteBudgetItem}>
              <input type="hidden" name="id" value={b._id} />
              <Button type="submit" size="sm" variant="ghost" aria-label={t.common.delete}>✕</Button>
            </form>
          </div>
        ))}
        <form action={addBudgetItem} className="grid gap-2 border-t pt-3 sm:grid-cols-[1fr_120px_auto]">
          <Input name="title" required maxLength={80} placeholder={t.budget.itemPlaceholder} aria-label={t.budget.item} />
          <Input name="planned" type="number" min={0} placeholder={t.budget.planned} aria-label={t.budget.planned} />
          <Button type="submit">+ {t.common.add}</Button>
        </form>
      </div>
    </div>
  );
}
