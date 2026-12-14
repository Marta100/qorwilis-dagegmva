import { requireRole } from "@/lib/auth";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { getMyWedding } from "@/lib/wedding";
import { addTask, deleteTask, toggleTask } from "@/app/actions/wedding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default async function ChecklistPage() {
  const s = await requireRole("couple");
  const [{ t }, w] = await Promise.all([getI18n(), getMyWedding(s.userId)]);
  const groups = new Map<number, typeof w.checklist>();
  for (const c of [...w.checklist].sort((a, b) => b.monthsBefore - a.monthsBefore)) {
    groups.set(c.monthsBefore, [...(groups.get(c.monthsBefore) ?? []), c]);
  }
  const done = w.checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">{t.checklist.title}</h1>
        <p className="text-muted-foreground">{fmt(t.dash.checklistProgress, { done, total: w.checklist.length })}</p>
      </div>

      <form action={addTask} className="grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_140px_auto]">
        <Input name="title" required maxLength={120} placeholder={t.checklist.newTask} aria-label={t.checklist.newTask} />
        <Input name="monthsBefore" type="number" min={0} max={24} defaultValue={3} aria-label={t.checklist.months} title={t.checklist.months} />
        <Button type="submit">+ {t.common.add}</Button>
      </form>

      {[...groups.entries()].map(([m, items]) => (
        <section key={m} className="space-y-2">
          <h2 className="text-lg font-semibold text-gold">
            {m === 0 ? t.checklist.weekOf : fmt(t.checklist.monthsBefore, { n: m })}
          </h2>
          <ul className="divide-y rounded-xl border bg-card">
            {items.map((c) => (
              <li key={c._id} className="flex items-center gap-3 px-4 py-2.5">
                <form action={toggleTask}>
                  <input type="hidden" name="id" value={c._id} />
                  <input type="hidden" name="done" value={String(!c.done)} />
                  <button
                    type="submit"
                    aria-label={c.title}
                    aria-pressed={c.done}
                    className={`flex size-5 items-center justify-center rounded border text-xs ${c.done ? "border-primary bg-primary text-primary-foreground" : ""}`}
                  >
                    {c.done ? "✓" : ""}
                  </button>
                </form>
                <span className={`flex-1 text-sm ${c.done ? "text-muted-foreground line-through" : ""}`}>{c.title}</span>
                <form action={deleteTask}>
                  <input type="hidden" name="id" value={c._id} />
                  <Button type="submit" size="xs" variant="ghost" aria-label={t.common.delete}>✕</Button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
