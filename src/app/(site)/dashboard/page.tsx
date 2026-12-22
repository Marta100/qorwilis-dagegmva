import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EVENT_ICONS } from "@/lib/config";
import { requireRole } from "@/lib/auth";
import { getUser, listRsvps } from "@/lib/dataService";
import { loadHostEvents } from "@/lib/host";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { daysUntil, formatEventDate, realCover, stamp } from "@/lib/event-utils";
import { flattenGuests } from "@/lib/stats";
import { CreateEventForm } from "@/components/event-forms";
import { planLabel } from "@/components/pricing-cards";

export const metadata = { title: "ჩემი ღონისძიებები" };

export default async function DashboardPage() {
  const s = await requireRole("host");
  const [{ t, locale }, events, user] = await Promise.all([getI18n(), loadHostEvents(s.userId), getUser(s.userId)]);
  // Profile from the store (MongoDB in production); the session's name is the fallback, then the email's local part.
  const greetName = user?.name?.trim() || s.name?.trim() || user?.email?.split("@")[0] || "";
  // eslint-disable-next-line react-hooks/purity -- server component, rendered per request
  const now = Date.now();
  const counts = await Promise.all(
    events.map(async (e) => {
      const rsvps = await listRsvps(e._id);
      const rows = flattenGuests(rsvps);
      return {
        yes: rows.filter((r) => r.status === "yes").length,
        no: rows.filter((r) => r.status === "no").length,
        // Answers (not people) that came in or changed in the last 24 hours.
        fresh: rsvps.filter((r) => now - new Date(r.updatedAt ?? r.createdAt).getTime() < 86_400_000).length,
      };
    }),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-full">
          {greetName && <p className="mb-1 max-w-[18rem] truncate text-sm text-muted-foreground sm:max-w-md" title={greetName}>{fmt(t.dash.hello, { name: greetName })}</p>}
          <h1 className="text-3xl font-semibold md:text-4xl">{t.dash.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/favorites" className="flex h-11 items-center gap-1.5 px-2 text-sm font-medium text-primary hover:underline"><Heart aria-hidden className="size-4" /> {t.dash.favorites}</Link>
          {events.length > 0 && (
            <a href="#create" className={buttonVariants({ className: "h-11 rounded-full px-5" })}><Plus aria-hidden className="size-4" /> {t.dash.createTitle}</a>
          )}
        </div>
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
                {realCover(e.coverUrl) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={realCover(e.coverUrl)} alt="" className="h-full w-full object-cover object-[50%_30%]" />
                )}
                <span className="absolute left-3 top-3 rounded-full bg-card/90 px-3 py-1 text-xs font-medium shadow-sm">
                  {EVENT_ICONS[e.type]} {t.eventTypes[e.type]}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-card/90 px-3 py-1 text-xs shadow-sm">{planLabel(t, e.plan)}</span>
              </div>
              <div className="p-5">
                <h2 className="font-heading text-xl font-semibold group-hover:text-primary">{e.title}</h2>
                <p className="mt-1 text-sm capitalize text-muted-foreground">{date}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                  <span className="rounded-full bg-sage-soft px-3 py-1 font-medium text-sage-ink">{fmt(t.dash.guestsCount, { n: counts[i].yes })}</span>
                  {counts[i].no > 0 && <span className="text-muted-foreground">{fmt(t.dash.declinedCount, { n: counts[i].no })}</span>}
                  {counts[i].fresh > 0 && <span className="font-medium text-primary">{fmt(t.dash.newToday, { n: counts[i].fresh })}</span>}
                </div>
                <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">
                    {e.rsvpDeadline && days > 0 ? fmt(t.dash.deadlineUntil, { date: stamp(e.rsvpDeadline).slice(0, 10) }) : ""}
                  </span>
                  <span className="text-muted-foreground">
                    {days > 0 ? fmt(t.dash.daysLeft, { n: days }) : days === 0 ? t.dash.today : t.dash.past}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}

        <div id="create" className="scroll-mt-24 rounded-2xl border-2 border-dashed border-gold/60 bg-card/60 p-5">
          <h2 className="mb-1 text-lg font-semibold">{t.dash.createTitle}</h2>
          {events.length === 0 && <p className="mb-3 text-sm text-muted-foreground">{t.dash.empty}</p>}
          <CreateEventForm />
        </div>
      </div>
    </div>
  );
}
