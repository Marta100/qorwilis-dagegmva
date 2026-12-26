import { themeStyle } from "@/lib/theme";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EVENT_ICONS } from "@/lib/config";
import { requireRole } from "@/lib/auth";
import { listRsvps } from "@/lib/dataService";
import { loadHostEvents } from "@/lib/host";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { daysUntil, formatEventDate, realCover, stamp } from "@/lib/event-utils";
import { CoverImage } from "@/components/cover-image";
import { flattenGuests } from "@/lib/stats";
import { CreateEventForm } from "@/components/event-forms";
import { planLabel } from "@/components/pricing-cards";

export async function generateMetadata() {
  return { title: (await getI18n()).t.nav.dashboard };
}

export default async function DashboardPage() {
  const s = await requireRole("host");
  const [{ t, locale }, events] = await Promise.all([getI18n(), loadHostEvents(s.userId)]);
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
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl font-normal">{t.dash.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/favorites" className={buttonVariants({ variant: "outline" })}><Heart aria-hidden className="size-5" /> {t.dash.favorites}</Link>
          {events.length > 0 && (
            <a href="#create" className={buttonVariants()}><Plus aria-hidden className="size-5" /> {t.dash.createTitle}</a>
          )}
        </div>
      </div>

      <div className="grid gap-7 md:grid-cols-2">
        {events.map((e, i) => {
          const days = daysUntil(e.date, now);
          const { date } = formatEventDate(e.date, locale);
          return (
            <Link
              key={e._id}
              href={`/dashboard/${e._id}`}
              className="group rounded-2xl"
            >
              <Card className="h-full gap-0 overflow-hidden py-0 transition group-hover:-translate-y-0.5 group-hover:shadow-md">
              <div className={`relative h-52 sm:h-60 tpl-${e.template}`} style={themeStyle(e.template, e.colors)}>
                {realCover(e.coverUrl) && <CoverImage src={realCover(e.coverUrl)!} crop={e.coverCrop} className="h-full w-full" />}
                <Badge variant="secondary" className="absolute left-4 top-4 bg-card/95 text-foreground shadow-sm">
                  {EVENT_ICONS[e.type]} {t.eventTypes[e.type]}
                </Badge>
                <Badge variant="secondary" className="absolute right-4 top-4 bg-card/95 text-foreground shadow-sm">{planLabel(t, e.plan)}</Badge>
              </div>
              <div className="p-6 sm:p-7">
                <h2 className="font-heading text-2xl font-semibold group-hover:text-primary">{e.title}</h2>
                <p className="mt-1 capitalize text-muted-foreground">{date}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <Badge variant="success" className="text-base">{fmt(t.dash.guestsCount, { n: counts[i].yes })}</Badge>
                  {counts[i].no > 0 && <span className="text-muted-foreground">{fmt(t.dash.declinedCount, { n: counts[i].no })}</span>}
                  {counts[i].fresh > 0 && <span className="font-medium text-primary">{fmt(t.dash.newToday, { n: counts[i].fresh })}</span>}
                </div>
                <div className="mt-4 flex flex-wrap justify-between gap-2 border-t pt-4 text-sm">
                  <span className="text-muted-foreground">
                    {e.rsvpDeadline && days > 0 ? fmt(t.dash.deadlineUntil, { date: stamp(e.rsvpDeadline).slice(0, 10) }) : ""}
                  </span>
                  <span className="text-muted-foreground">
                    {days > 0 ? fmt(t.dash.daysLeft, { n: days }) : days === 0 ? t.dash.today : t.dash.past}
                  </span>
                </div>
              </div>
              </Card>
            </Link>
          );
        })}

        <Card id="create" className="scroll-mt-24 border-2 border-dashed border-gold/60 bg-card/60 shadow-none md:col-span-full"><CardContent>
          <h2 className="mb-2 text-2xl font-semibold">{t.dash.createTitle}</h2>
          {events.length === 0 && <p className="mb-3 text-muted-foreground">{t.dash.empty}</p>}
          <CreateEventForm />
        </CardContent></Card>
      </div>
    </div>
  );
}
