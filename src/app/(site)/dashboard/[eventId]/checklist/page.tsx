import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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
    <Card><CardContent className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold">{t.checklist.title}</h2>
        <p className="text-sm text-muted-foreground">{fmt(t.checklist.progress, { done, total: event.checklist.length })}</p>
        <Progress value={pct} aria-label={t.checklist.title} className="mt-4 [&_[data-slot=progress-indicator]]:bg-sage" />
      </div>
      {groups.map((m) => (
        <div key={m}>
          <h3 className="mb-2 text-xl font-semibold text-primary">{m === 0 ? t.checklist.lastMonth : fmt(t.checklist.monthsBefore, { n: m })}</h3>
          <ul className="divide-y">
            {event.checklist.filter((c) => c.monthsBefore === m).map((c) => <TaskRow key={c._id} eventId={eventId} task={c} />)}
          </ul>
        </div>
      ))}
      <form action={addTask.bind(null, eventId)} className="flex flex-wrap gap-3 border-t pt-7">
        <Input name="title" required maxLength={160} placeholder={t.checklist.addPlaceholder} aria-label={t.checklist.addPlaceholder} className="min-w-48 flex-1" />
        <Input name="monthsBefore" type="number" min={0} max={24} defaultValue={1} aria-label={t.checklist.months} className="w-28" />
        <Button type="submit"><Plus aria-hidden className="size-5" /> {t.common.add}</Button>
      </form>
    </CardContent></Card>
  );
}
