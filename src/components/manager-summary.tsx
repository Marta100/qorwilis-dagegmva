import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { AGE_GROUPS, BRAND, EVENT_ICONS, NO_SEAT, ageGroupsFor, pick, type AgeGroup, type Locale, pkgUnder6 } from "@/lib/config";
import { listCategories, listRsvps, getVendorsByIds, type EventDoc } from "@/lib/dataService";
import { fmt, type Dict } from "@/lib/i18n";
import { formatEventDate, stamp } from "@/lib/event-utils";
import { calcPackage, dropAnswered, flattenGuests, guestStats } from "@/lib/stats";

/** Printable one-page summary for the venue manager: headcount, kids by age, timeline, services. */
export async function ManagerSummary({ event, t, locale, heading: H = "h1" }: { event: EventDoc; t: Dict; locale: Locale; heading?: "h1" | "h2" }) {
  const [rsvps, vendors, categories] = await Promise.all([listRsvps(event._id), getVendorsByIds(event.selectedVendors), listCategories()]);
  const rows = flattenGuests(dropAnswered(rsvps));
  const stats = guestStats(rows, event.type === "wedding", pkgUnder6(event.type));
  const wedding = event.type === "wedding";
  // Under-6 rows are marked "no seat" wherever the package leaves them out (weddings, christenings, engagements).
  const noSeatRow = stats.under6Rule;
  // Weddings use one schema: legacy 0-3 guests are under 6 (no seat), legacy 4-10 are seated like 6-10.
  const y: Record<AgeGroup, number> = wedding
    ? { ...stats.ages.yes, under6: stats.ages.yes.under6 + stats.ages.yes.child0_3, child6_10: stats.ages.yes.child6_10 + stats.ages.yes.child4_10, child0_3: 0, child4_10: 0 }
    : stats.ages.yes;
  // Corporate: employees only (no children), plus who pays.
  const corporate = event.type === "corporate";
  const pkg = calcPackage(stats, event.package, corporate);
  const fee = corporate && event.gift.enabled && event.gift.fee ? event.gift.fee : 0;
  const collected = fee * stats.byStatus.yes;
  // A package without a price is not set up yet: printing "0 ₾" would mislead the venue.
  const hasPackage = event.package.basePrice > 0;
  const notes = rsvps.filter((r) => r.note && r.status === "yes" && rows.some((x) => x.rsvpId === r._id));
  const { date, time } = formatEventDate(event.date, locale);
  const s = t.summary;

  return (
    <Card className="print-area mx-auto block max-w-4xl p-6 md:p-10 print:text-[13px]">
      <header className="flex items-start justify-between gap-4 border-b-2 max-sm:flex-col print:flex-row border-foreground pb-4">
        <div>
          <H className="text-3xl font-semibold">{EVENT_ICONS[event.type]} {event.title}</H>
          <p className="mt-1 capitalize">{date} · {time}</p>
          <p>{event.locationName}{event.address ? `, ${event.address}` : ""}</p>
        </div>
        <div className="text-sm text-muted-foreground sm:text-right print:text-xs">
          {event.hosts && <p><span className="font-medium text-foreground">{s.host}:</span> {event.hosts}</p>}
          <p className="mt-1 font-heading text-base text-foreground">{BRAND.name}</p>
          <p>{s.title}</p>
        </div>
      </header>

      <section className="mt-9 print:mt-5">
        <h2 className="mb-3 text-xl font-semibold print:mb-2 print:text-base">{s.headcount}</h2>
        {/* Same counting as the guest list and package: teens count as adults; at weddings under-6s take no seat,
            so the cards add up to the seated total and the under-6s are shown beside it, not inside it. */}
        {corporate ? (
          <div className="rounded-xl border border-border p-5 print:p-3 text-center">
            <p className="text-4xl font-semibold print:text-3xl">{stats.byStatus.yes}</p>
            <p className="text-foreground/85">{s.employees}</p>
          </div>
        ) : (<>
        <div className="grid gap-4 sm:grid-cols-3 print:grid-cols-3 print:gap-2">
          {[
            [s.totalPeople, wedding ? stats.counted : stats.byStatus.yes, wedding && y.under6 ? fmt(s.under6Extra, { n: y.under6 }) : ""],
            [s.adults, stats.adultsYes, y.teen11 ? (wedding ? fmt(s.inclTeens, { n: y.teen11 }) : fmt(t.kpi.teens, { n: y.teen11 })) : ""],
            [s.kids, wedding ? y.child6_10 : stats.kidsYes, ""],
          ].map(([label, n, sub]) => (
            <div key={label} className="rounded-xl border border-border p-5 print:p-3 text-center">
              <p className="text-4xl font-semibold print:text-3xl">{n}</p>
              <p className="text-foreground/85">{label}</p>
              {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
            </div>
          ))}
        </div>
        <Table className="mt-3 print:text-[13px]">
          <TableBody>
            {AGE_GROUPS.filter((a) => ageGroupsFor(event.type, event.adultsOnly).includes(a) || y[a] > 0).map((a) => (
              <TableRow key={a} className={noSeatRow && a === NO_SEAT ? "text-muted-foreground" : undefined}>
                <TableCell className="px-0 py-3 print:py-1.5">{t.ageGroups[a]}{noSeatRow && a === NO_SEAT && <span className="text-xs"> · {s.noSeat}</span>}</TableCell>
                <TableCell className="px-0 py-3 print:py-1.5 text-right font-semibold">{y[a]}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </>)}
      </section>

      {corporate && (
        <section className="mt-9 print:mt-5">
          <h2 className="mb-3 text-xl font-semibold print:mb-2 print:text-base">{s.payment}</h2>
          {fee ? (
            <>
              <p>{fmt(s.employeeFee, { fee })}</p>
              <p className="mt-1">{fmt(s.collected, { n: stats.byStatus.yes, fee, sum: collected })}</p>
            </>
          ) : (
            <p>{s.companyPays}</p>
          )}
        </section>
      )}

      {hasPackage && (
        <section className="mt-9 print:mt-5">
          <h2 className="mb-3 text-xl font-semibold print:mb-2 print:text-base">{s.package}</h2>
          <p>
            {pkg.mode === "kidsCenter" ? (
              <>{t.pkg.modeKidsCenter}: <b>{fmt(t.pkg.kidsFormula, { n: pkg.kids, price: event.package.basePrice })} + {event.package.parentsOrder ?? 0} ₾</b></>
            ) : pkg.mode === "perGuest" ? (
              <>{t.pkg.modePerGuest}: <b>{fmt(corporate ? t.pkg.employeeFormula : t.pkg.perGuestFormula, { n: pkg.guests, price: event.package.basePrice })}</b></>
            ) : (
              <>
                {t.pkg.fixedFormula}: <b>{event.package.basePrice} ₾ + {pkg.extraCost} ₾</b>
                {event.package.includedAdults > 0 && <> · {corporate ? t.pkg.includedEmployees : t.pkg.includedAdults}: <b>{event.package.includedAdults}</b></>}
                {!corporate && event.package.includedKids > 0 && <> · {t.pkg.includedKids}: <b>{event.package.includedKids}</b></>}
              </>
            )}
          </p>
          <p className="mt-1">
            {t.pkg.total}: <b>{pkg.total} ₾</b>
          </p>
          {fee > 0 && <p className="mt-1">{s.companyShare}: <b>{Math.max(0, pkg.total - collected)} ₾</b></p>}
        </section>
      )}

      {event.timeline.length > 0 && (
        <section className="mt-9 print:mt-5">
          <h2 className="mb-3 text-xl font-semibold print:mb-2 print:text-base">{s.timeline}</h2>
          <Table className="print:text-[13px]">
            <TableBody>
              {event.timeline.map((i, k) => (
                <TableRow key={k}>
                  <TableCell className="w-24 px-0 py-3 print:py-1.5 font-semibold">{i.time}</TableCell>
                  <TableCell className="px-0 py-3 print:py-1.5">{i.title}</TableCell>
                  <TableCell className="px-0 py-3 print:py-1.5 text-right text-muted-foreground">{i.place}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}

      <section className="mt-9 print:mt-5">
        <h2 className="mb-3 text-xl font-semibold print:mb-2 print:text-base">{s.services}</h2>
        {vendors.length === 0 ? (
          <p className="text-muted-foreground">{s.noServices}</p>
        ) : (
          <ul className="space-y-1">
            {vendors.map((v) => {
              const c = categories.find((x) => x.slug === v.category);
              return (
                <li key={v._id} className="flex justify-between gap-3 border-b border-border py-3 print:py-1.5">
                  <span><b>{v.name}</b> <span className="text-muted-foreground">— {c ? pick(c.name, locale) : v.category}</span></span>
                  <span className="whitespace-nowrap text-muted-foreground">{v.phone}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {notes.length > 0 && (
        <section className="mt-9 print:mt-5">
          <h2 className="mb-3 text-xl font-semibold print:mb-2 print:text-base">{s.notes}</h2>
          <ul className="space-y-1">
            {notes.map((r) => (
              <li key={r._id}><b>{r.name}:</b> {r.note}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 text-right text-sm text-muted-foreground">{fmt(s.generated, { date: stamp(new Date()) })}</p>
    </Card>
  );
}
