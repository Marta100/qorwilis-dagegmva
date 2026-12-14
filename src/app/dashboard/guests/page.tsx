import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PLANS } from "@/lib/config";
import { fmt, formatDate } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { getMyWedding, isSetUp } from "@/lib/wedding";
import { getDb } from "@/lib/data";
import { deleteInvitation } from "@/app/actions/wedding";
import { ConfirmSubmit, NewInvitationForm, ShareLink } from "@/components/guest-tools";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export default async function GuestsPage() {
  const s = await requireRole("couple");
  const [{ t, locale }, w] = await Promise.all([getI18n(), getMyWedding(s.userId)]);
  const invs = await (await getDb()).invitations.find({ wedding: w._id }, { sort: { createdAt: -1 } });
  const limit = PLANS[w.plan].limit;
  const atLimit = invs.length >= limit;
  const gifts = invs.filter((i) => i.giftAt);

  const statusBadge = (st: string) =>
    st === "yes" ? (
      <Badge className="bg-green-100 text-green-800">{t.guests.statusYes}</Badge>
    ) : st === "no" ? (
      <Badge variant="destructive">{t.guests.statusNo}</Badge>
    ) : (
      <Badge variant="secondary">{t.guests.statusPending}</Badge>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{t.guests.title}</h1>
        {invs.length > 0 && (
          <a href="/api/export/guests" className={buttonVariants({ variant: "outline" })}>⬇ {t.guests.exportExcel}</a>
        )}
      </div>

      {!isSetUp(w) ? (
        <div className="rounded-xl border border-gold bg-accent p-5">
          <p className="mb-3">{t.guests.setupFirst}</p>
          <Link href="/dashboard/wedding" className={buttonVariants()}>{t.dash.setupCta}</Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>
              {Number.isFinite(limit)
                ? fmt(t.guests.usage, { used: invs.length, limit })
                : fmt(t.guests.usageUnlimited, { used: invs.length })}
            </span>
            {atLimit && (
              <>
                <span className="text-destructive">{t.guests.limitReached}</span>
                <Link href="/dashboard/plan" className={buttonVariants({ size: "sm" })}>{t.wedding.upgrade}</Link>
              </>
            )}
          </div>
          <NewInvitationForm disabled={atLimit} />
        </>
      )}

      {invs.length === 0 ? (
        <p className="text-muted-foreground">{t.guests.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="p-3">{t.guests.colGuest}</th>
                <th className="p-3">{t.guests.colStatus}</th>
                <th className="p-3">{t.guests.colPeople}</th>
                <th className="p-3">{t.guests.colMessage}</th>
                <th className="p-3">{t.guests.colLink}</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {invs.map((i) => (
                <tr key={i._id} className="border-t align-top">
                  <td className="p-3 font-medium">{i.guestName}</td>
                  <td className="p-3">{statusBadge(i.status)}</td>
                  <td className="p-3">{i.status === "yes" ? `${i.attending} / ${i.maxPeople}` : `— / ${i.maxPeople}`}</td>
                  <td className="max-w-56 p-3 text-muted-foreground">{i.message}</td>
                  <td className="p-3"><ShareLink token={i.token} guestName={i.guestName} /></td>
                  <td className="p-3">
                    <form action={deleteInvitation}>
                      <input type="hidden" name="id" value={i._id} />
                      <ConfirmSubmit label={t.common.delete} confirm={t.guests.confirmDelete} />
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h2 className="text-xl font-semibold">🏺 {t.guests.giftsTitle}</h2>
        <p className="text-sm text-muted-foreground">{t.guests.giftsHelp}</p>
        {gifts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.guests.noGifts}</p>
        ) : (
          <ul className="divide-y">
            {gifts.map((g) => (
              <li key={g._id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span>
                  <span className="font-medium">{g.guestName}</span>
                  {g.giftMessage && <span className="text-muted-foreground"> — {g.giftMessage}</span>}
                </span>
                <span>
                  {g.giftAmount != null && <span className="font-semibold">{g.giftAmount}₾ </span>}
                  <span className="text-muted-foreground">{formatDate(g.giftAt, locale)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
