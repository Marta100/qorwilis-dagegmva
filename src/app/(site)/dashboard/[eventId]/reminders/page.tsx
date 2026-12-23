import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell } from "lucide-react";
import { planFeatures, TEST_UNLOCK_ALL_FEATURES } from "@/lib/config";
import { loadHostEvent } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { ProLock } from "@/components/pro-lock";

// Preview only: reminders are not sent yet.
export default async function RemindersPage({ params }: PageProps<"/dashboard/[eventId]/reminders">) {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  const { t } = await getI18n();
  const r = t.reminders;
  const list = (
    <ul className="mt-7 space-y-4">
      {[r.r1, r.r2, r.r3, r.r4].map((x) => (
        <li key={x} className="flex items-center justify-between gap-3 rounded-xl border bg-background p-5">
          <span className="flex items-center gap-3"><Bell aria-hidden className="size-6 shrink-0 text-primary" /> {x}</span>
          <Badge variant="secondary">{r.soon}</Badge>
        </li>
      ))}
    </ul>
  );
  if (!planFeatures(event.plan).pro)
    return (
      <ProLock eventId={eventId} title={r.title} text={r.lockedText} icon={<Bell aria-hidden className="size-9" strokeWidth={1.5} />}>
        <div className="pointer-events-none select-none opacity-60 blur-[1px]">{list}</div>
      </ProLock>
    );
  return (
    <Card><CardContent>
      <div className="flex items-center gap-2">
        <h2 className="text-2xl font-semibold">{r.title}</h2>
        {!TEST_UNLOCK_ALL_FEATURES && <Badge variant="gold">{t.common.pro}</Badge>}
      </div>
      <p className="mt-1 text-muted-foreground">{r.subtitle}</p>
      {list}
    </CardContent></Card>
  );
}
