import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, Images, MessageSquareText, Star, Store, Users } from "lucide-react";
import { Donut, MonthBars, Spark, Trend } from "@/components/admin-chart";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ADMIN_COLLECTIONS, type AdminCollection } from "@/lib/admin-schema";
import { collectionStats, dashboardLists, hasCollection, waiting } from "@/lib/adminService";
import { optionLabel } from "@/lib/admin-view";
import { requireRole } from "@/lib/auth";
import { pick } from "@/lib/config";
import { stamp } from "@/lib/event-utils";
import { fmt, formatDate } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

/** The coloured number cards, in order. White text reads on both ends of every gradient. */
const TILES = [
  { name: "users", icon: Users, tone: "from-[#6d4be0] to-[#4f33b8]" },
  { name: "events", icon: CalendarDays, tone: "from-[#14803f] to-[#0e6632]" },
  { name: "rsvps", icon: MessageSquareText, tone: "from-[#b8560a] to-[#97440a]" },
  { name: "vendors", icon: Store, tone: "from-[#2467d6] to-[#1a4fae]" },
  { name: "photos", icon: Images, tone: "from-[#d02668] to-[#a81b52]" },
  { name: "reviews", icon: Star, tone: "from-[#0c7a86] to-[#095d67]" },
] as const;
const day = (date: string) => date.slice(5).split("-").reverse().join(".");
const percent = (n: number, of: number) => `${of ? Math.round((n / of) * 100) : 0}%`;

/** A white card of the grid, with an optional link at the bottom. */
function Panel({ title, more, href, className, children }: { title: React.ReactNode; more?: string; href?: string; className?: string; children: React.ReactNode }) {
  return (
    <Card size="sm" className={cn("min-w-0", className)}>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="flex-1">{children}</CardContent>
      {href && <CardFooter className="justify-center"><Link href={href} className={buttonVariants({ variant: "ghost", size: "sm" })}>{more} <ArrowRight aria-hidden /></Link></CardFooter>}
    </Card>
  );
}

export default async function AdminDashboard() {
  await requireRole("admin");
  const [{ t, locale }, stats, requests, lists] = await Promise.all([
    getI18n(), Promise.all(ADMIN_COLLECTIONS.filter(hasCollection).map(collectionStats)), waiting(), dashboardLists(),
  ]);
  const a = t.admin;
  const of = (name: AdminCollection) => stats.find((s) => s.name === name)!;
  const [events, rsvps] = [of("events"), of("rsvps")];
  const label = (name: AdminCollection, value: string) => optionLabel(t, locale, name, of(name).group!, value);
  const older = events.total - events.groups.reduce((sum, g) => sum + g.n, 0); // engagements, no longer a choice
  const types = [...events.groups, ...(older > 0 ? [{ value: "engagement", n: older }] : [])].map((g) => ({ key: g.value, label: label("events", g.value), n: g.n, href: g.value === "engagement" ? undefined : `/admin/events?type=${g.value}` }));
  const mostVendors = lists.categories[0]?.n ?? 0;

  return (
    <div className="grid gap-4 lg:grid-cols-6">
      <h2 className="sr-only">{a.dashboard}</h2>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:col-span-6 xl:grid-cols-6">
        {TILES.map(({ name, icon: Icon, tone }) => {
          const s = of(name);
          return (
            <li key={name}>
              <Link href={`/admin/${name}`} className={cn("flex h-full flex-col rounded-2xl bg-linear-to-br p-3.5 text-white shadow-sm transition hover:shadow-md", tone)}>
                <span className="mb-auto text-sm font-medium">{a.collections[name]}</span>
                <span className="flex items-center justify-between gap-2">
                  <span className="text-3xl font-semibold tabular-nums">{s.total}</span>
                  <Icon aria-hidden className="size-7 shrink-0" />
                </span>
                <span className="text-sm">{fmt(a.week, { n: s.week })}</span>
                <Spark values={s.days.map((d) => d.n)} />
              </Link>
            </li>
          );
        })}
      </ul>

      <Panel title={a.perDay} className="lg:col-span-6 xl:col-span-2">
        <Trend labels={{ events: a.collections.events, rsvps: a.collections.rsvps }} days={events.days.map((d, i) => ({ day: day(d.date), events: d.n, rsvps: rsvps.days[i].n }))} />
      </Panel>
      <Panel title={a.byType} className="lg:col-span-3 xl:col-span-2"><Donut items={types} total={events.total} label={a.total} /></Panel>
      <Panel title={a.collections.rsvps} className="lg:col-span-3 xl:col-span-2">
        <ul className="divide-y">
          {rsvps.groups.map((g) => (
            <li key={g.value}>
              <Link href={`/admin/rsvps?status=${g.value}`} aria-label={`${label("rsvps", g.value)}: ${g.n}`} className="flex gap-3 py-2.5 hover:underline">
                <span className="flex-1">{label("rsvps", g.value)}</span><b className="tabular-nums">{g.n}</b><span className="w-14 text-right text-muted-foreground tabular-nums">{percent(g.n, rsvps.total)}</span>
              </Link>
            </li>
          ))}
          <li className="flex gap-3 py-2.5 font-semibold"><span className="flex-1">{a.total}</span><span className="tabular-nums">{rsvps.total}</span><span className="w-14" /></li>
        </ul>
      </Panel>

      <Panel title={a.top} href="/admin/events" more={a.openTable} className="lg:col-span-3 xl:col-span-2">
        {lists.top.length === 0 ? <p className="text-muted-foreground">{a.none}</p> : (
          <Table>
            <TableHeader><TableRow><TableHead className="px-0">{a.collections.events}</TableHead><TableHead className="px-0 text-right">{a.answers}</TableHead></TableRow></TableHeader>
            <TableBody>
              {lists.top.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="max-w-0 px-0"><Link href={`/admin/events/${e.id}`} className="block truncate hover:underline">{e.title}</Link></TableCell>
                  <TableCell className="w-24 px-0 text-right font-semibold tabular-nums">{e.n}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
      <Panel title={a.totals} className="lg:col-span-3 xl:col-span-2">
        <ul className="divide-y">
          {stats.map((s) => (
            <li key={s.name} className="py-2.5">
              <Link href={`/admin/${s.name}`} aria-label={`${a.openTable}: ${a.collections[s.name]}`} className="flex justify-between gap-3 hover:underline">
                <span>{a.collections[s.name]}</span><b className="tabular-nums">{s.total}</b>
              </Link>
              <div className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                {s.newest && <span>{fmt(a.newest, { date: stamp(s.newest) })}</span>}
                {/* Events and replies have their own cards. */}
                {s.name !== "events" && s.name !== "rsvps" && s.groups.filter((g) => g.n).map((g) => <Link key={g.value} href={`/admin/${s.name}?${s.group}=${g.value}`} className="underline underline-offset-4 hover:text-foreground">{label(s.name, g.value)}: {g.n}</Link>)}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title={<span className="flex items-center gap-2"><Bell aria-hidden className="size-5" /> {a.attention} ({requests.length})</span>} href="/admin/requests" more={a.requests} className="border-destructive/30 bg-[#fdeeee] lg:col-span-6 xl:col-span-2">
        {requests.length === 0 && <p>{a.noPending}</p>}
        <ul className="divide-y divide-destructive/20">
          {requests.slice(0, 5).map((r) => (
            <li key={r.kind + r.id} className="flex items-center gap-3 py-2.5">
              <Link href={`/admin/${r.kind === "plan" ? "events" : "vendors"}/${r.id}`} className="min-w-0 flex-1 truncate hover:underline">{r.title}</Link>
              <Badge variant="destructive">{a.waiting[r.kind]}</Badge>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={a.monthly} className="lg:col-span-3 xl:col-span-2">
        <MonthBars unit={a.collections.events} months={lists.months.map(({ month, n }) => ({ month: new Date(`${month}-15`).toLocaleDateString(locale === "ka" ? "ka-GE" : "en-GB", { month: "short" }), n }))} />
      </Panel>
      <Panel title={a.latest} className="lg:col-span-3 xl:col-span-2">
        <ul className="divide-y">
          {lists.latest.map((r) => {
            const Icon = TILES.find((x) => x.name === r.name)!.icon;
            return (
              <li key={r.id}>
                <Link href={`/admin/${r.name}/${r.id}`} className="flex items-center gap-3 py-2.5 hover:underline">
                  <Icon aria-label={a.collections[r.name]} className="size-5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <span className="text-sm whitespace-nowrap text-muted-foreground">{formatDate(r.createdAt, locale, false)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title={a.byCategory} href="/admin/vendors" more={a.openTable} className="lg:col-span-6 xl:col-span-2">
        {lists.categories.length === 0 && <p className="text-muted-foreground">{a.none}</p>}
        <div className="space-y-2">
          {lists.categories.slice(0, 6).map((c) => (
            <Link key={c.slug} href={`/admin/vendors?category=${c.slug}`} className="block hover:underline">
              <span className="mb-1 flex justify-between gap-3"><span>{pick(c.name, locale) || c.slug}</span><b className="tabular-nums">{c.n}</b></span>
              <Progress value={(c.n / mostVendors) * 100} aria-hidden />
            </Link>
          ))}
        </div>
      </Panel>
    </div>
  );
}
