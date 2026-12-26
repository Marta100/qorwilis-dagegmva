"use client";
import { Card, CardContent } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/form-field";
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useMemo, useState, useTransition } from "react";
import { savePackage } from "@/app/actions/events";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import type { PackageSettings } from "@/lib/data/types";
import { calcPackage, packageMode, type GuestStats } from "@/lib/stats";
import { succeeded, useToast } from "@/components/toast";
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
    <FormField label={label} hint={hint}>
      <Input
        type="number"
        inputMode="decimal"
        min={0}
        value={String(s[k] ?? 0)}
        onChange={(e) => setS((x) => ({ ...x, [k]: Math.max(0, Number(e.target.value) || 0) }))}
       
      />
    </FormField>
  );
  const toggle = (k: "babiesFree", label: string) => (
    <Label className="cursor-pointer justify-between gap-4 rounded-xl border bg-background p-5 font-normal">
      {label}
      <Switch checked={s[k]} onCheckedChange={(on) => setS((x) => ({ ...x, [k]: on }))} />
    </Label>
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
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="h-fit"><CardContent className="space-y-7">
        <div>
          <h2 className="text-2xl font-semibold">{p.title}</h2>
          <p className="mt-2 text-muted-foreground">{corporate ? p.subtitleCorporate : stats.under6Rule ? p.subtitleWedding : p.subtitle}</p>
        </div>
        <FieldSet>
          <FieldLegend variant="label">{p.modeLabel}</FieldLegend>
          {/* An empty value means the chosen mode was pressed again: keep it. */}
          <ToggleGroup variant="outline" value={[mode]} onValueChange={([m]) => m && setS((x) => ({ ...x, mode: m as (typeof modes)[number] }))} aria-label={p.modeLabel}
            className={cn("grid w-full gap-2", modes.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
            {modes.map((m) => (
              <ToggleGroupItem key={m} value={m} className="h-full rounded-2xl">
                {m === "perGuest" ? p.modePerGuest : m === "fixed" ? p.modeFixed : p.modeKidsCenter}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <FieldDescription>{perGuest ? p.modePerGuestHint : kidsCenter ? p.modeKidsCenterHint : p.modeFixedHint}</FieldDescription>
        </FieldSet>
        {num("basePrice", perGuest ? p.perGuestPrice : kidsCenter ? p.perChildPrice : p.basePrice)}
        {kidsCenter && num("parentsOrder", p.parentsOrder, p.parentsOrderHint)}
        {!kidsCenter && <div className="grid gap-6 sm:grid-cols-2">
          {num("includedAdults", corporate ? (perGuest ? p.maxEmployees : p.includedEmployees) : perGuest ? p.maxAdults : p.includedAdults, p.zeroHint)}
          {!corporate && num("includedKids", perGuest ? p.maxKids : p.includedKids, p.zeroHint)}
          {!perGuest && num("extraAdult", corporate ? p.extraEmployee : p.extraAdult)}
          {!perGuest && !corporate && num("extraKid", p.extraKid)}
        </div>}
        {!stats.under6Rule && !corporate && toggle("babiesFree", p.babiesFree)}
        {stats.under6Rule && !stats.wedding && <p className="rounded-xl bg-muted px-5 py-4 text-sm text-muted-foreground">{p.under6Rule}</p>}
        <Button
          type="button"
          disabled={pending || !dirty}
          className="w-full rounded-full"
          onClick={() =>
            start(async () => {
              const ok = await succeeded(savePackage(eventId, s));
              toast(ok ? p.saved : t.common.error, ok ? "ok" : "error");
            })
          }
        >
          {pending ? t.common.saving : t.common.save}
        </Button>
      </CardContent></Card>

      <section className="space-y-6">
        {/* Kids center has no package limits, so there is no limit status to report once a price is set. */}
        {(unset || !kidsCenter) && <Alert
          role="status"
          className={cn(
            "border-2 text-lg font-medium",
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
        </Alert>}

        <div className={cn("grid gap-6", corporate ? "grid-cols-1" : "sm:grid-cols-2")}>
          {(corporate
            ? [{ label: p.employees, used: r.adults, limit: s.includedAdults, extra: r.extraAdults }]
            : [
                { label: p.adults, used: r.adults, limit: s.includedAdults, extra: r.extraAdults },
                { label: p.kids, used: r.kids, limit: s.includedKids, extra: r.extraKids },
              ]
          ).map((x) => (
            <Card key={x.label}><CardContent>
              <p className="text-sm text-muted-foreground">{x.label}</p>
              <p className="mt-1 text-4xl font-semibold">
                {x.used}
                {x.limit > 0 && <span className="text-lg font-normal text-muted-foreground"> / {x.limit}</span>}
              </p>
              {x.limit > 0 && (
                <Progress value={bar(x.used, x.limit)} aria-label={x.label} className={cn("mt-4", x.extra > 0 ? "[&_[data-slot=progress-indicator]]:bg-terracotta" : x.limit - x.used <= 2 ? "[&_[data-slot=progress-indicator]]:bg-gold" : "[&_[data-slot=progress-indicator]]:bg-sage")} />
              )}
              {x.extra > 0 && <p className="mt-2 text-sm font-medium text-terracotta">+{x.extra} {p.extra}</p>}
              {x.label === p.kids && freeBabies > 0 && <p className="mt-2 text-sm text-muted-foreground">{fmt(p.babiesNote, { n: freeBabies })}</p>}
              {x.label === p.kids && stats.pkgNoSeat > 0 && <p className="mt-2 text-sm text-muted-foreground">{fmt(p.under6Note, { n: stats.pkgNoSeat })}</p>}
            </CardContent></Card>
          ))}
        </div>

        {!unset && <Card><CardContent>
          {/* The caption names the formula behind the total, so the number never looks arbitrary. */}
          <p className="mb-5 font-medium">{p.formula}: {perGuest ? p.modePerGuest : kidsCenter ? p.modeKidsCenterHint : p.fixedFormula}</p>
          <dl className="space-y-3">
            {kidsCenter ? (
              <>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{fmt(p.kidsFormula, { n: r.kids, price: money(s.basePrice) })}</dt><dd className="whitespace-nowrap">{money(r.kids * s.basePrice)} ₾</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{p.parentsOrderLine}</dt><dd className="whitespace-nowrap">{money(s.parentsOrder ?? 0)} ₾</dd></div>
              </>
            ) : perGuest ? (
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{fmt(corporate ? p.employeeFormula : p.perGuestFormula, { n: r.guests, price: money(s.basePrice) })}</dt><dd className="whitespace-nowrap">{money(r.total)} ₾</dd></div>
            ) : (
              <>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{p.basePackage}</dt><dd className="whitespace-nowrap">{money(s.basePrice)} ₾</dd></div>
                {r.extraAdults > 0 && (
                  <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{corporate ? p.employees : p.adults}: +{r.extraAdults} × {money(s.extraAdult)} ₾</dt><dd className="whitespace-nowrap">{money(r.extraAdults * s.extraAdult)} ₾</dd></div>
                )}
                {r.extraKids > 0 && (
                  <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{p.kids}: +{r.extraKids} × {money(s.extraKid)} ₾</dt><dd className="whitespace-nowrap">{money(r.extraKids * s.extraKid)} ₾</dd></div>
                )}
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{p.extraCost}</dt><dd className={r.extraCost ? "font-medium text-terracotta" : ""}>{money(r.extraCost)} ₾</dd></div>
              </>
            )}
            <div className="flex items-baseline justify-between border-t pt-5">
              <dt className="font-semibold">{p.total}</dt>
              <dd className="whitespace-nowrap text-4xl font-semibold text-primary">{money(r.total)} ₾</dd>
            </div>
          </dl>
        </CardContent></Card>}
      </section>
    </div>
  );
}
