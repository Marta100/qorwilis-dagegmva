import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { getMyWedding, isSetUp } from "@/lib/wedding";
import { getDb } from "@/lib/data";
import { buttonVariants } from "@/components/ui/button";

function daysUntil(date: string) {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000);
}

export default async function DashboardHome() {
  const s = await requireRole("couple");
  const [{ t }, w] = await Promise.all([getI18n(), getMyWedding(s.userId)]);
  const invs = await (await getDb()).invitations.find({ wedding: w._id });

  const stats = {
    total: invs.length,
    yes: invs.filter((i) => i.status === "yes").length,
    no: invs.filter((i) => i.status === "no").length,
    pending: invs.filter((i) => i.status === "pending").length,
    headcount: invs.reduce((n, i) => n + (i.status === "yes" ? i.attending : 0), 0),
    gifts: invs.reduce((n, i) => n + (i.giftAmount ?? 0), 0),
  };
  const daysLeft = w.date ? daysUntil(w.date) : null;
  const done = w.checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">{fmt(t.dash.welcome, { name: s.name })}</h1>
        {daysLeft != null && daysLeft >= 0 && (
          <p className="mt-1 text-lg text-gold">{fmt(t.dash.daysLeft, { n: daysLeft })}</p>
        )}
      </div>

      {!isSetUp(w) && (
        <div className="rounded-xl border border-gold bg-accent p-5">
          <p className="mb-3">{t.dash.setupFirst}</p>
          <Link href="/dashboard/wedding" className={buttonVariants()}>{t.dash.setupCta}</Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[
          [t.dash.statInvites, stats.total],
          [t.dash.statYes, stats.yes],
          [t.dash.statNo, stats.no],
          [t.dash.statPending, stats.pending],
          [t.dash.statHeadcount, stats.headcount],
          [t.dash.statGifts, `${stats.gifts}₾`],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="font-heading text-3xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-card p-4">
        <div className="mb-2 flex justify-between text-sm">
          <Link href="/dashboard/checklist" className="font-medium hover:text-primary">{t.dash.checklist}</Link>
          <span className="text-muted-foreground">{fmt(t.dash.checklistProgress, { done, total: w.checklist.length })}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-gold" style={{ width: `${w.checklist.length ? (done / w.checklist.length) * 100 : 0}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/dashboard/guests" className={buttonVariants()}>{t.dash.guests}</Link>
        <Link href="/dashboard/preview" className={buttonVariants({ variant: "outline" })}>{t.dash.preview}</Link>
        <Link href="/vendors" className={buttonVariants({ variant: "outline" })}>{t.nav.catalog}</Link>
      </div>
    </div>
  );
}
