"use client";
import { useMemo, useState, useTransition } from "react";
import { savePackage } from "@/app/actions/events";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import type { PackageSettings } from "@/lib/data/types";
import { calcPackage, packageMode, type GuestStats } from "@/lib/stats";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const money = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** corporate: employees only (no children, kid limits or age toggles); the venue may be a party space. */
export function PackageCalculator({ eventId, stats, initial, birthday = false, corporate = false }: { eventId: string; stats: GuestStats; initial: PackageSettings; birthday?: boolean; corporate?: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const p = t.pkg;
  const [s, setS] = useState(initial);
  const [pending, start] = useTransition();
  const r = useMemo(() => calcPackage(stats, s, corporate), [stats, s, corporate]);
  const dirty = JSON.stringify(s) !== JSON.stringify(initial);

  const num = (k: keyof PackageSettings, label: string, hint?: string) => (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <Input
        type="number"
        inputMode="decimal"
        min={0}
        value={String(s[k] ?? 0)}
        onChange={(e) => setS((x) => ({ ...x, [k]: Math.max(0, Number(e.target.value) || 0) }))}
        className="h-11 text-lg"
      />
      {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
    </label>
  );
  const toggle = (k: "babiesFree", label: string) => (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border bg-background px-4 py-3">
      <span className="text-sm">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={s[k]}
        onClick={() => setS((x) => ({ ...x, [k]: !x[k] }))}
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition", s[k] ? "bg-sage" : "bg-input")}
      >
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", s[k] ? "left-[1.375rem]" : "left-0.5")} />
      </button>
    </label>
  );

  const mode = packageMode(s, stats.wedding);
  const perGuest = mode === "perGuest";
  const kidsCenter = mode === "kidsCenter";
  const modes = birthday ? (["perGuest", "fixed", "kidsCenter"] as const) : (["perGuest", "fixed"] as const);
  const extraPeople = r.extraAdults + r.extraKids;
  // No price yet: show what to fill in, not a green "all fine, 0 ₾".
  const unset = s.basePrice === 0;
  const freeBabies = s.babiesFree && !stats.under6Rule ? stats.ages.yes.child0_3 : 0;
  const bar = (used: number, limit: number) => (limit > 0 ? Math.min(100, (used / limit) * 100) : 0);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
        <div>
          <h2 className="text-xl font-semibold">{p.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{corporate ? p.subtitleCorporate : stats.under6Rule ? p.subtitleWedding : p.subtitle}</p>
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-1.5 text-sm font-medium">{p.modeLabel}</legend>
          <div className={cn("grid gap-1 rounded-xl border bg-background p-1", modes.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2")}>
            {modes.map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setS((x) => ({ ...x, mode: m }))}
                className={cn("rounded-lg px-3 py-2 text-sm font-medium transition", mode === m ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted")}>
                {m === "perGuest" ? p.modePerGuest : m === "fixed" ? p.modeFixed : p.modeKidsCenter}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">{perGuest ? p.modePerGuestHint : kidsCenter ? p.modeKidsCenterHint : p.modeFixedHint}</p>
        </fieldset>
        {num("basePrice", perGuest ? p.perGuestPrice : kidsCenter ? p.perChildPrice : p.basePrice)}
        {kidsCenter && num("parentsOrder", p.parentsOrder, p.parentsOrderHint)}
        {!kidsCenter && <div className="grid grid-cols-2 gap-3">
          {num("includedAdults", corporate ? (perGuest ? p.maxEmployees : p.includedEmployees) : perGuest ? p.maxAdults : p.includedAdults, p.zeroHint)}
          {!corporate && num("includedKids", perGuest ? p.maxKids : p.includedKids, p.zeroHint)}
          {!perGuest && num("extraAdult", corporate ? p.extraEmployee : p.extraAdult)}
          {!perGuest && !corporate && num("extraKid", p.extraKid)}
        </div>}
        {!stats.under6Rule && !corporate && toggle("babiesFree", p.babiesFree)}
        {stats.under6Rule && !stats.wedding && <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">{p.under6Rule}</p>}
        <Button
          type="button"
          disabled={pending || !dirty}
          className="h-11 w-full rounded-full"
          onClick={() =>
            start(async () => {
              const res = await savePackage(eventId, s);
              toast(res.ok ? p.saved : t.common.error, res.ok ? "ok" : "error");
            })
          }
        >
          {pending ? t.common.saving : t.common.save}
        </Button>
      </section>

      <section className="space-y-4">
        {/* Kids center has no package limits, so there is no limit status to report once a price is set. */}
        {(unset || !kidsCenter) && <div
          role="status"
          className={cn(
            "rounded-2xl border-2 p-4 text-sm font-medium",
            unset && "border-dashed border-border bg-card text-muted-foreground",
            !unset && r.level === "over" && "border-terracotta bg-terracotta-soft text-terracotta",
            !unset && r.level === "near" && "border-gold bg-amber-soft",
            !unset && r.level === "ok" && "border-sage/50 bg-sage-soft text-sage-ink",
          )}
        >
          {unset
            ? p.unset
            : r.level === "over"
            ? perGuest ? fmt(p.overLimit, { n: extraPeople }) : fmt(p.over, { n: extraPeople, cost: money(r.extraCost) })
            : r.level === "near"
              ? fmt(p.near, { n: Math.max(0, r.spotsLeft ?? 0) })
              : p.ok}
        </div>}

        <div className={cn("grid gap-3", corporate ? "grid-cols-1" : "grid-cols-2")}>
          {(corporate
            ? [{ label: p.employees, used: r.adults, limit: s.includedAdults, extra: r.extraAdults }]
            : [
                { label: p.adults, used: r.adults, limit: s.includedAdults, extra: r.extraAdults },
                { label: p.kids, used: r.kids, limit: s.includedKids, extra: r.extraKids },
              ]
          ).map((x) => (
            <div key={x.label} className="rounded-2xl border bg-card p-4 shadow-sm">
              <p className="text-sm text-muted-foreground">{x.label}</p>
              <p className="mt-1 text-3xl font-semibold">
                {x.used}
                {x.limit > 0 && <span className="text-lg font-normal text-muted-foreground"> / {x.limit}</span>}
              </p>
              {x.limit > 0 && (
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", x.extra > 0 ? "bg-terracotta" : x.limit - x.used <= 2 ? "bg-gold" : "bg-sage")} style={{ width: `${bar(x.used, x.limit)}%` }} />
                </div>
              )}
              {x.extra > 0 && <p className="mt-2 text-sm font-medium text-terracotta">+{x.extra} {p.extra}</p>}
              {x.label === p.kids && freeBabies > 0 && <p className="mt-2 text-sm text-muted-foreground">{fmt(p.babiesNote, { n: freeBabies })}</p>}
              {x.label === p.kids && stats.pkgNoSeat > 0 && <p className="mt-2 text-sm text-muted-foreground">{fmt(p.under6Note, { n: stats.pkgNoSeat })}</p>}
            </div>
          ))}
        </div>

        {!unset && <div className="rounded-2xl border bg-card p-5 shadow-sm">
          {/* The caption names the formula behind the total, so the number never looks arbitrary. */}
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{p.formula}: {perGuest ? p.modePerGuest : kidsCenter ? p.modeKidsCenterHint : p.fixedFormula}</p>
          <dl className="space-y-2 text-sm">
            {kidsCenter ? (
              <>
                <div className="flex justify-between"><dt className="text-muted-foreground">{fmt(p.kidsFormula, { n: r.kids, price: money(s.basePrice) })}</dt><dd>{money(r.kids * s.basePrice)} ₾</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">{p.parentsOrderLine}</dt><dd>{money(s.parentsOrder ?? 0)} ₾</dd></div>
              </>
            ) : perGuest ? (
              <div className="flex justify-between"><dt className="text-muted-foreground">{fmt(corporate ? p.employeeFormula : p.perGuestFormula, { n: r.guests, price: money(s.basePrice) })}</dt><dd>{money(r.total)} ₾</dd></div>
            ) : (
              <>
                <div className="flex justify-between"><dt className="text-muted-foreground">{p.basePackage}</dt><dd>{money(s.basePrice)} ₾</dd></div>
                {r.extraAdults > 0 && (
                  <div className="flex justify-between"><dt className="text-muted-foreground">{corporate ? p.employees : p.adults}: +{r.extraAdults} × {money(s.extraAdult)} ₾</dt><dd>{money(r.extraAdults * s.extraAdult)} ₾</dd></div>
                )}
                {r.extraKids > 0 && (
                  <div className="flex justify-between"><dt className="text-muted-foreground">{p.kids}: +{r.extraKids} × {money(s.extraKid)} ₾</dt><dd>{money(r.extraKids * s.extraKid)} ₾</dd></div>
                )}
                <div className="flex justify-between"><dt className="text-muted-foreground">{p.extraCost}</dt><dd className={r.extraCost ? "font-medium text-terracotta" : ""}>{money(r.extraCost)} ₾</dd></div>
              </>
            )}
            <div className="flex items-baseline justify-between border-t pt-3">
              <dt className="font-semibold">{p.total}</dt>
              <dd className="text-3xl font-semibold text-primary">{money(r.total)} ₾</dd>
            </div>
          </dl>
        </div>}
      </section>
    </div>
  );
}
