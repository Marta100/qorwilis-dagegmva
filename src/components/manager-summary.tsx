import { BRAND, EVENT_ICONS, pick, type Locale } from "@/lib/config";
import { listCategories, listRsvps, getVendorsByIds, type EventDoc } from "@/lib/dataService";
import { fmt, type Dict } from "@/lib/i18n";
import { formatEventDate } from "@/lib/event-utils";
import { calcPackage, flattenGuests, guestStats, visibleRows } from "@/lib/stats";

/** Printable one-page summary for the venue manager: headcount, kids by age, timeline, services. */
export async function ManagerSummary({ event, t, locale }: { event: EventDoc; t: Dict; locale: Locale }) {
  const [rsvps, vendors, categories] = await Promise.all([listRsvps(event._id), getVendorsByIds(event.selectedVendors), listCategories()]);
  const { rows } = visibleRows(flattenGuests(rsvps), event.plan);
  const stats = guestStats(rows);
  const y = stats.ages.yes;
  const pkg = calcPackage(stats, event.package);
  const hasPackage = event.package.basePrice > 0 || event.package.includedAdults > 0 || event.package.includedKids > 0;
  const notes = rsvps.filter((r) => r.note && r.status !== "no" && rows.some((x) => x.rsvpId === r._id));
  const { date, time } = formatEventDate(event.date, locale);
  const s = t.summary;

  return (
    <article className="print-area mx-auto max-w-3xl rounded-2xl border bg-white p-6 text-[13px] text-neutral-900 shadow-sm md:p-8">
      <header className="flex items-start justify-between gap-4 border-b-2 border-neutral-800 pb-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-neutral-500">{s.title}</p>
          <h1 className="mt-1 text-2xl font-semibold">{EVENT_ICONS[event.type]} {event.title}</h1>
          <p className="mt-1 capitalize">{date} · {time}</p>
          <p>{event.locationName}{event.address ? `, ${event.address}` : ""}</p>
        </div>
        <div className="text-right text-xs text-neutral-500">
          {event.hosts && <p><span className="font-medium text-neutral-800">{s.host}:</span> {event.hosts}</p>}
          <p className="mt-1 font-heading text-base text-neutral-800">{BRAND.name}</p>
        </div>
      </header>

      <section className="mt-5">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">{s.headcount}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            [s.totalPeople, stats.byStatus.yes],
            [s.adults, y.adult],
            [s.teens, y.teen11],
            [s.kids, y.child0_3 + y.child4_10],
          ].map(([label, n]) => (
            <div key={label} className="rounded-lg border border-neutral-300 p-3 text-center">
              <p className="text-3xl font-bold">{n}</p>
              <p className="text-xs text-neutral-600">{label}</p>
            </div>
          ))}
        </div>
        <table className="mt-3 w-full border-collapse text-left">
          <tbody>
            {(["child0_3", "child4_10", "teen11", "adult"] as const).map((a) => (
              <tr key={a} className="border-b border-neutral-200">
                <td className="py-1.5">{t.ageGroups[a]}</td>
                <td className="py-1.5 text-right font-semibold">{y[a]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {stats.byStatus.maybe > 0 && <p className="mt-2 text-neutral-600">{fmt(s.maybeNote, { n: stats.byStatus.maybe })}</p>}
      </section>

      {hasPackage && (
        <section className="mt-5">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">{s.package}</h2>
          <p>
            {t.pkg.base}: <b>{event.package.basePrice} ₾</b>
            {event.package.includedAdults > 0 && <> · {t.pkg.includedAdults}: <b>{event.package.includedAdults}</b></>}
            {event.package.includedKids > 0 && <> · {t.pkg.includedKids}: <b>{event.package.includedKids}</b></>}
          </p>
          <p className="mt-1">
            {t.pkg.extraCost}: <b>{pkg.extraCost} ₾</b> · {t.pkg.total}: <b>{pkg.total} ₾</b>
          </p>
        </section>
      )}

      {event.timeline.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">{s.timeline}</h2>
          <table className="w-full border-collapse">
            <tbody>
              {event.timeline.map((i, k) => (
                <tr key={k} className="border-b border-neutral-200">
                  <td className="w-16 py-1.5 font-semibold">{i.time}</td>
                  <td className="py-1.5">{i.title}</td>
                  <td className="py-1.5 text-right text-neutral-600">{i.place}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="mt-5">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">{s.services}</h2>
        {vendors.length === 0 ? (
          <p className="text-neutral-500">{s.noServices}</p>
        ) : (
          <ul className="space-y-1">
            {vendors.map((v) => {
              const c = categories.find((x) => x.slug === v.category);
              return (
                <li key={v._id} className="flex justify-between gap-3 border-b border-neutral-200 py-1.5">
                  <span><b>{v.name}</b> <span className="text-neutral-500">— {c ? pick(c.name, locale) : v.category}</span></span>
                  <span className="whitespace-nowrap text-neutral-600">{v.phone}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {notes.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">{s.notes}</h2>
          <ul className="space-y-1">
            {notes.map((r) => (
              <li key={r._id}><b>{r.name}:</b> {r.note}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-6 text-right text-[11px] text-neutral-400">{fmt(s.generated, { date: new Date().toLocaleString("en-GB", { timeZone: "Asia/Tbilisi" }) })}</p>
    </article>
  );
}
