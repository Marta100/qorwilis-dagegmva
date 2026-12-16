import { EVENT_ICONS, PLANS } from "@/lib/config";
import { loadHostEvent, loadHostEvents } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { getOrigin } from "@/lib/origin";
import { formatEventDate } from "@/lib/event-utils";
import { EventSwitcher, ShareBox, TabNav, type Tab } from "@/components/dashboard-nav";
import { planLabel } from "@/components/pricing-cards";

export default async function EventLayout({ children, params }: LayoutProps<"/dashboard/[eventId]">) {
  const { eventId } = await params;
  const { session, event } = await loadHostEvent(eventId);
  const [{ t, locale }, events, origin] = await Promise.all([getI18n(), loadHostEvents(session.userId), getOrigin()]);
  const base = `/dashboard/${eventId}`;
  const pro = PLANS[event.plan].pro;
  const tabs: Tab[] = [
    { href: base, label: `👥 ${t.dash.tabs.guests}` },
    { href: `${base}/package`, label: `🧮 ${t.dash.tabs.package}` },
    { href: `${base}/summary`, label: `📋 ${t.dash.tabs.summary}` },
    { href: `${base}/details`, label: `✉ ${t.dash.tabs.details}` },
    { href: `${base}/services`, label: `🏪 ${t.dash.tabs.services}` },
    { href: `${base}/budget`, label: `💰 ${t.dash.tabs.budget}` },
    { href: `${base}/checklist`, label: `✅ ${t.dash.tabs.checklist}` },
    { href: `${base}/album`, label: `📸 ${t.dash.tabs.album}`, pro: !pro },
    { href: `${base}/reminders`, label: `🔔 ${t.dash.tabs.reminders}`, pro: true },
    { href: `${base}/plan`, label: `⭐ ${t.dash.tabs.plan}` },
  ];
  const { date, time } = formatEventDate(event.date, locale);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <EventSwitcher current={eventId} events={events.map((e) => ({ id: e._id, title: e.title }))} />
        <span className="rounded-full bg-champagne px-3 py-1 text-xs font-medium">⭐ {planLabel(t, event.plan)}</span>
      </div>
      <header className="print:hidden">
        <p className="text-sm text-muted-foreground">
          {EVENT_ICONS[event.type]} {t.eventTypes[event.type]} · <span className="capitalize">{date}</span> · {time}
        </p>
        <h1 className="mt-1 text-3xl font-semibold md:text-4xl">{event.title}</h1>
      </header>
      <div className="print:hidden">
        <ShareBox url={`${origin}/invite/${eventId}`} title={event.title} />
      </div>
      <TabNav tabs={tabs} />
      <div>{children}</div>
    </div>
  );
}
