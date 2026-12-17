import { Plus } from "lucide-react";
import { addTask } from "@/app/actions/events";
import { loadHostEvent } from "@/lib/host";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { TaskRow } from "@/components/dashboard-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default async function ChecklistPage({ params }: PageProps<"/dashboard/[eventId]/checklist">) {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  const { t } = await getI18n();
  const done = event.checklist.filter((c) => c.done).length;
  const groups = [...new Set(event.checklist.map((c) => c.monthsBefore))].sort((a, b) => b - a);
  const pct = event.checklist.length ? Math.round((done / event.checklist.length) * 100) : 0;

  return (
    <section className="space-y-5 rounded-2xl border bg-card p-5 shadow-sm">
      <div>
        <h2 className="text-xl font-semibold">{t.checklist.title}</h2>
        <p className="text-sm text-muted-foreground">{fmt(t.checklist.progress, { done, total: event.checklist.length })}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-sage" style={{ width: `${pct}%` }} />
        </div>
      </div>
      {groups.map((m) => (
        <div key={m}>
          <h3 className="text-sm font-semibold text-primary">{m === 0 ? t.checklist.lastMonth : fmt(t.checklist.monthsBefore, { n: m })}</h3>
          <ul className="divide-y">
            {event.checklist.filter((c) => c.monthsBefore === m).map((c) => <TaskRow key={c._id} eventId={eventId} task={c} />)}
          </ul>
        </div>
      ))}
      <form action={addTask.bind(null, eventId)} className="flex flex-wrap gap-2 border-t pt-4">
        <Input name="title" required maxLength={160} placeholder={t.checklist.addPlaceholder} aria-label={t.checklist.addPlaceholder} className="h-10 min-w-48 flex-1" />
        <Input name="monthsBefore" type="number" min={0} max={24} defaultValue={1} aria-label={t.checklist.months} className="h-10 w-20" />
        <Button type="submit" className="h-11 rounded-full px-5"><Plus aria-hidden className="size-4" /> {t.common.add}</Button>
      </form>
    </section>
  );
}
