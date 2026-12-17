import Link from "next/link";
import { EVENT_ICONS } from "@/lib/config";
import { requireRole } from "@/lib/auth";
import { listRsvps } from "@/lib/dataService";
import { loadHostEvents } from "@/lib/host";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { daysUntil, formatEventDate } from "@/lib/event-utils";
import { flattenGuests } from "@/lib/stats";
import { CreateEventForm } from "@/components/event-forms";
import { planLabel } from "@/components/pricing-cards";

export const metadata = { title: "ჩემი ღონისძიებები" };

export default async function DashboardPage() {
  const s = await requireRole("host");
  const [{ t, locale }, events] = await Promise.all([getI18n(), loadHostEvents(s.userId)]);
  const counts = await Promise.all(
    events.map(async (e) => flattenGuests(await listRsvps(e._id)).filter((r) => r.status === "yes").length),
  );
  // eslint-disable-next-line react-hooks/purity -- server component, rendered per request
  const now = Date.now();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-semibold md:text-4xl">{t.dash.title}</h1>
        <Link href="/dashboard/favorites" className="flex h-11 items-center text-sm font-medium text-primary hover:underline">♡ {t.dash.favorites}</Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {events.map((e, i) => {
          const days = daysUntil(e.date, now);
          const { date } = formatEventDate(e.date, locale);
          return (
            <Link
              key={e._id}
              href={`/dashboard/${e._id}`}
              className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className={`relative h-32 tpl-${e.template}`}>
                {e.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.coverUrl} alt="" className="h-full w-full object-cover" />
                )}
                <span className="absolute left-3 top-3 rounded-full bg-card/90 px-3 py-1 text-xs font-medium shadow-sm">
                  {EVENT_ICONS[e.type]} {t.eventTypes[e.type]}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-card/90 px-3 py-1 text-xs shadow-sm">{planLabel(t, e.plan)}</span>
              </div>
              <div className="p-5">
                <h2 className="font-heading text-xl font-semibold group-hover:text-primary">{e.title}</h2>
                <p className="mt-1 text-sm capitalize text-muted-foreground">{date}</p>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="rounded-full bg-sage-soft px-3 py-1 font-medium text-sage">{fmt(t.dash.guestsCount, { n: counts[i] })}</span>
                  <span className="text-muted-foreground">
                    {days > 0 ? fmt(t.dash.daysLeft, { n: days }) : days === 0 ? t.dash.today : t.dash.past}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}

        <div className="rounded-2xl border-2 border-dashed border-gold/60 bg-card/60 p-5">
          <h2 className="mb-1 text-lg font-semibold">{t.dash.createTitle}</h2>
          {events.length === 0 && <p className="mb-3 text-sm text-muted-foreground">{t.dash.empty}</p>}
          <CreateEventForm />
        </div>
      </div>
    </div>
  );
}
