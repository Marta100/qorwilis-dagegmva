import Link from "next/link";
import { Download, Lock } from "lucide-react";
import { ageGroupsFor, planFeatures } from "@/lib/config";
import { loadGuests, loadHostEvent } from "@/lib/host";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { AddGuestForm, GuestTable } from "@/components/guest-table";
import { KpiCards } from "@/components/kpi-cards";
import { PlanPicker } from "@/components/plan-picker";
import { buttonVariants } from "@/components/ui/button";
import { planLabel } from "@/components/pricing-cards";

export default async function GuestsPage({ params }: PageProps<"/dashboard/[eventId]">) {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  const [{ t }, { rows, over, stats, countedAll }] = await Promise.all([getI18n(), loadGuests(eventId)]);
  const limit = planFeatures(event.plan).limit;
  const left = Number.isFinite(limit) ? limit - countedAll : Infinity;

  return (
    <div className="space-y-6">
      <KpiCards stats={stats} t={t} wedding={event.type === "wedding"} eventId={eventId} expected={event.expectedGuests} corporate={event.type === "corporate"} />
      <PlanPicker eventId={eventId} value={event.expectedGuests} plan={event.plan} limit={limit} />

      {over > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-gold bg-amber-soft p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm font-medium">{fmt(t.guests.limitBanner, { plan: planLabel(t, event.plan), limit, n: over })}</p>
          <Link href={`/dashboard/${eventId}/plan`} className={buttonVariants({ className: "h-11 rounded-full px-5" })}>{t.common.upgrade}</Link>
        </div>
      ) : (
        left <= 5 && (
          <p className="rounded-2xl border border-gold/60 bg-amber-soft p-3 text-sm">
            {fmt(t.guests.limitNear, { plan: planLabel(t, event.plan), n: Math.max(0, left) })}{" "}
            <Link href={`/dashboard/${eventId}/plan`} className="font-medium text-primary underline">{t.common.upgrade}</Link>
          </p>
        )
      )}

      <section className="rounded-2xl border bg-card p-4 shadow-sm md:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">{t.guests.title}</h2>
          <div className="flex flex-wrap gap-2">
            <AddGuestForm eventId={eventId} ageGroups={ageGroupsFor(event.type, event.adultsOnly)} />
            {over > 0 ? (
              <Link href={`/dashboard/${eventId}/plan`} title={t.guests.exportLocked} className={buttonVariants({ variant: "outline", className: "h-11 rounded-full text-muted-foreground" })}>
                <Lock aria-hidden className="size-4" /> {t.guests.export}
              </Link>
            ) : (
              <a href={`/api/export/guests?event=${eventId}`} className={buttonVariants({ variant: "outline", className: "h-11 rounded-full" })}>
                <Download aria-hidden className="size-4" /> {t.guests.export}
              </a>
            )}
          </div>
        </div>
        <GuestTable eventId={eventId} rows={rows} />
      </section>
    </div>
  );
}
