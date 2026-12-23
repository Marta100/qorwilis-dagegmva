import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
        <Alert variant="warning" role="status" className="flex flex-wrap items-center gap-4 border-2">
          <p className="flex-1 basis-72 text-lg font-medium">{fmt(t.guests.limitBanner, { plan: planLabel(t, event.plan), limit, n: over })}</p>
          <Link href={`/dashboard/${eventId}/plan`} className={buttonVariants()}>{t.common.upgrade}</Link>
        </Alert>
      ) : (
        left <= 5 && (
          <Alert variant="warning" role="status"><AlertDescription>
            {fmt(t.guests.limitNear, { plan: planLabel(t, event.plan), n: Math.max(0, left) })}{" "}
            <Link href={`/dashboard/${eventId}/plan`} className="font-medium text-primary underline">{t.common.upgrade}</Link>
          </AlertDescription></Alert>
        )
      )}

      <Card><CardContent>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold">{t.guests.title}</h2>
          <div className="flex flex-wrap gap-3">
            <AddGuestForm eventId={eventId} ageGroups={ageGroupsFor(event.type, event.adultsOnly)} />
            {over > 0 ? (
              <Link href={`/dashboard/${eventId}/plan`} title={t.guests.exportLocked} className={buttonVariants({ variant: "outline", className: "text-muted-foreground" })}>
                <Lock aria-hidden className="size-5" /> {t.guests.export}
              </Link>
            ) : (
              <a href={`/api/export/guests?event=${eventId}`} className={buttonVariants({ variant: "outline" })}>
                <Download aria-hidden className="size-5" /> {t.guests.export}
              </a>
            )}
          </div>
        </div>
        <GuestTable eventId={eventId} rows={rows} />
      </CardContent></Card>
    </div>
  );
}
