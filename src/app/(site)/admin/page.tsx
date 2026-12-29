import Link from "next/link";
import { DailyChart } from "@/components/admin-chart";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ADMIN_COLLECTIONS } from "@/lib/admin-schema";
import { collectionStats, hasCollection } from "@/lib/adminService";
import { fieldLabel, optionLabel } from "@/lib/admin-view";
import { requireRole } from "@/lib/auth";
import { stamp } from "@/lib/event-utils";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminDashboard() {
  await requireRole("admin");
  const [{ t, locale }, stats] = await Promise.all([getI18n(), Promise.all(ADMIN_COLLECTIONS.filter(hasCollection).map(collectionStats))]);
  const a = t.admin;
  return (
    <div className="gap-5 sm:columns-2 lg:columns-3">
      {stats.map((s) => (
        <Card key={s.name} className="mb-5 break-inside-avoid">
          <CardHeader><CardTitle>{a.collections[s.name]}</CardTitle></CardHeader>
          <CardContent className="flex-1 space-y-4">
            <p><span className="text-muted-foreground">{a.total}:</span> <span className="text-4xl font-semibold tabular-nums">{s.total}</span></p>
            <div className="text-sm text-muted-foreground">
              <p>{fmt(a.week, { n: s.week })}</p>
              {s.newest && <p>{fmt(a.newest, { date: stamp(s.newest) })}</p>}
            </div>
            {s.days.some((d) => d.n) && <DailyChart label={a.perDay} unit={a.added} days={s.days.map(({ date, n }) => ({ day: date.slice(5).split("-").reverse().join("."), n }))} />}
            {s.group && s.total > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">{fieldLabel(t, s.group)}</p>
                <div className="space-y-1">
                  {s.groups.map((g) => {
                    const label = optionLabel(t, locale, s.name, s.group!, g.value);
                    return (
                      <Link key={g.value} href={`/admin/${s.name}?${s.group}=${g.value}`} aria-label={`${label}: ${g.n}`} className="-mx-2 block rounded-lg px-2 py-1.5 text-sm hover:bg-muted/60">
                        <span className="mb-1 flex justify-between gap-3"><span>{label}</span><b className="tabular-nums">{g.n}</b></span>
                        <Progress value={(g.n / s.total) * 100} aria-hidden />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter><Link href={`/admin/${s.name}`} aria-label={`${a.openTable}: ${a.collections[s.name]}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{a.openTable}</Link></CardFooter>
        </Card>
      ))}
    </div>
  );
}
