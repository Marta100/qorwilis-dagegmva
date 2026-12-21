import type { Metadata } from "next";
import QRCode from "qrcode";
import Link from "next/link";
import { Star } from "lucide-react";
import { EVENT_ICONS, PLANS } from "@/lib/config";
import { loadGuests, loadHostEvent, loadHostEvents } from "@/lib/host";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { getOrigin } from "@/lib/origin";
import { formatEventDate } from "@/lib/event-utils";
import { EventSwitcher, ShareBox, TabNav, type Tab } from "@/components/dashboard-nav";
import { planLabel } from "@/components/pricing-cards";

export async function generateMetadata({ params }: LayoutProps<"/dashboard/[eventId]">): Promise<Metadata> {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  return { title: event.title, robots: { index: false } };
}

export default async function EventLayout({ children, params }: LayoutProps<"/dashboard/[eventId]">) {
  const { eventId } = await params;
  const { session, event } = await loadHostEvent(eventId);
  const [{ t, locale }, events, origin] = await Promise.all([getI18n(), loadHostEvents(session.userId), getOrigin()]);
  const base = `/dashboard/${eventId}`;
  const pro = PLANS[event.plan].pro;
  const limit = PLANS[event.plan].limit;
  const { countedAll } = await loadGuests(eventId);
  const tabs: Tab[] = [
    { href: base, label: t.dash.tabs.guests, icon: "guests" },
    { href: `${base}/details`, label: t.dash.tabs.details, icon: "details" },
    { href: `${base}/package`, label: t.dash.tabs.package, icon: "package" },
    { href: `${base}/summary`, label: t.dash.tabs.summary, icon: "summary" },
    { href: `${base}/services`, label: t.dash.tabs.services, icon: "services", more: true },
    { href: `${base}/budget`, label: t.dash.tabs.budget, icon: "budget", more: true },
    { href: `${base}/checklist`, label: t.dash.tabs.checklist, icon: "checklist", more: true },
    { href: `${base}/album`, label: t.dash.tabs.album, icon: "album", pro: !pro, more: true },
    { href: `${base}/reminders`, label: t.dash.tabs.reminders, icon: "reminders", pro: true, more: true },
    { href: `${base}/plan`, label: t.dash.tabs.plan, icon: "plan", more: true },
  ];
  const { date, time } = formatEventDate(event.date, locale);
  const inviteUrl = `${origin}/invite/${eventId}`;
  const qr = await QRCode.toDataURL(inviteUrl, { width: 480, margin: 1, color: { dark: "#3b2f22", light: "#ffffff" } });

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <EventSwitcher current={eventId} events={events.map((e) => ({ id: e._id, title: e.title }))} />
        <Link href={`${base}/plan`} className="flex h-11 items-center gap-1.5 rounded-full bg-champagne px-4 text-sm font-medium"><Star aria-hidden className="size-4 text-gold" /> {Number.isFinite(limit) ? <span title={planLabel(t, event.plan)}>{fmt(t.dash.planUsage, { n: countedAll, limit })}</span> : planLabel(t, event.plan)}</Link>
      </div>
      <header className="print:hidden">
        <p className="text-sm text-muted-foreground">
          {EVENT_ICONS[event.type]} {t.eventTypes[event.type]} · <span className="capitalize">{date}</span> · {time}
        </p>
        <h1 className="mt-1 text-3xl font-semibold md:text-4xl">{event.title}</h1>
      </header>
      <div className="print:hidden">
        <ShareBox url={inviteUrl} title={event.title} qr={qr} />
      </div>
      <TabNav tabs={tabs} moreLabel={t.dash.more} />
      <div>{children}</div>
    </div>
  );
}
