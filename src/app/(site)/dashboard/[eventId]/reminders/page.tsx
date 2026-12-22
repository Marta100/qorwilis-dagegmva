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
    <ul className="mt-5 space-y-2">
      {[r.r1, r.r2, r.r3, r.r4].map((x) => (
        <li key={x} className="flex items-center justify-between gap-3 rounded-xl border bg-card/80 px-4 py-3 text-sm">
          <span className="flex items-center gap-2"><Bell aria-hidden className="size-4 shrink-0 text-primary" /> {x}</span>
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">{r.soon}</span>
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
    <section className="rounded-2xl border bg-card p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-semibold">{r.title}</h2>
        {!TEST_UNLOCK_ALL_FEATURES && <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-gold-foreground">{t.common.pro}</span>}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{r.subtitle}</p>
      {list}
    </section>
  );
}
