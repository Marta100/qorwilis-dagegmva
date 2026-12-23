import { buttonVariants } from "@/components/ui/button";
import type { Metadata } from "next";
import Link from "next/link";
import { Star } from "lucide-react";
import { EVENT_ICONS, planFeatures, TEST_UNLOCK_ALL_FEATURES } from "@/lib/config";
import { loadGuests, loadHostEvent, loadHostEvents } from "@/lib/host";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { formatEventDate } from "@/lib/event-utils";
import { EventSwitcher, TabNav, type Tab } from "@/components/dashboard-nav";
import { planLabel } from "@/components/pricing-cards";

export async function generateMetadata({ params }: LayoutProps<"/dashboard/[eventId]">): Promise<Metadata> {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  return { title: event.title, robots: { index: false } };
}

export default async function EventLayout({ children, params }: LayoutProps<"/dashboard/[eventId]">) {
  const { eventId } = await params;
  const { session, event } = await loadHostEvent(eventId);
  const [{ t, locale }, events] = await Promise.all([getI18n(), loadHostEvents(session.userId)]);
  const base = `/dashboard/${eventId}`;
  const pro = planFeatures(event.plan).pro;
  const limit = planFeatures(event.plan).limit;
  const { countedAll } = await loadGuests(eventId);
  const tabs: Tab[] = [
    { href: base, label: t.dash.tabs.guests, icon: "guests" },
    { href: `${base}/details`, label: t.dash.tabs.details, icon: "details" },
    { href: `${base}/package`, label: t.dash.tabs.package, icon: "package" },
    { href: `${base}/summary`, label: t.dash.tabs.summary, icon: "summary" },
    { href: `${base}/services`, label: t.dash.tabs.services, icon: "services" },
    { href: `${base}/budget`, label: t.dash.tabs.budget, icon: "budget" },
    { href: `${base}/checklist`, label: t.dash.tabs.checklist, icon: "checklist" },
    { href: `${base}/album`, label: t.dash.tabs.album, icon: "album", pro: !pro },
    { href: `${base}/reminders`, label: t.dash.tabs.reminders, icon: "reminders", pro: !TEST_UNLOCK_ALL_FEATURES },
    { href: `${base}/plan`, label: t.dash.tabs.plan, icon: "plan" },
  ];
  const { date, time } = formatEventDate(event.date, locale);

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <EventSwitcher current={eventId} events={events.map((e) => ({ id: e._id, title: e.title }))} />
        <Link href={`${base}/plan`} className={buttonVariants({ variant: "outline", className: "border-gold/60 bg-champagne hover:bg-champagne/70" })}><Star aria-hidden className="size-5 fill-gold text-gold" /> {Number.isFinite(limit) ? <span title={planLabel(t, event.plan)}>{fmt(t.dash.planUsage, { n: countedAll, limit })}</span> : planLabel(t, event.plan)}</Link>
      </div>
      <header className="print:hidden">
        <p className="text-muted-foreground">
          {EVENT_ICONS[event.type]} {t.eventTypes[event.type]} · <span className="capitalize">{date}</span> · {time}
        </p>
        <h1 className="mt-2 text-4xl font-semibold">{event.title}</h1>
        {TEST_UNLOCK_ALL_FEATURES && <p className="mt-2 text-sm text-muted-foreground">{t.dash.testingMode}</p>}
      </header>
      <TabNav tabs={tabs} />
      <div>{children}</div>
    </div>
  );
}
