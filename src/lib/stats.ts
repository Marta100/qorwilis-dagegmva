// Pure guest statistics and package math. Used on the server and in client components.
import { KID_GROUPS, NO_SEAT, type AgeGroup, type GuestStatus, type PlanId, planFeatures } from "./config";
import type { PackageSettings, RsvpDoc } from "./data/types";

export type GuestRow = {
  rsvpId: string;
  name: string;
  /** Family / group tag: the name of the person who answered. */
  group: string;
  isPrimary: boolean;
  status: GuestStatus;
  ageGroup: AgeGroup;
  note?: string;
  source: RsvpDoc["source"];
  at: string;
  createdAt: string;
};

/** A guest the host listed as pending who has since answered shows once: the answer wins. */
export function dropAnswered(rsvps: RsvpDoc[]) {
  const key = (n: string) => n.trim().toLowerCase();
  const answered = new Set(rsvps.filter((r) => r.status !== "pending").map((r) => key(r.name)));
  return rsvps.filter((r) => r.status !== "pending" || !answered.has(key(r.name)));
}

/** One row per person: the guest who answered plus each added family member. */
export function flattenGuests(rsvps: RsvpDoc[]): GuestRow[] {
  return rsvps.flatMap((r) => [
    { rsvpId: r._id, name: r.name, group: r.group || r.name, isPrimary: true, status: r.status, ageGroup: r.ageGroup, note: r.note, source: r.source, at: r.updatedAt ?? r.createdAt, createdAt: r.createdAt },
    ...r.members.map((m) => ({
      rsvpId: r._id, name: m.name, group: r.group || r.name, isPrimary: false, status: r.status, ageGroup: m.ageGroup, source: r.source, at: r.updatedAt ?? r.createdAt, createdAt: r.createdAt,
    })),
  ]);
}

export type AgeCounts = Record<AgeGroup, number>;
const zero = (): AgeCounts => ({ adult: 0, child0_3: 0, child4_10: 0, teen11: 0, under6: 0, child6_10: 0 });

export type GuestStats = {
  byStatus: Record<GuestStatus, number>;
  ages: Record<GuestStatus, AgeCounts>;
  adultsYes: number;
  kidsYes: number;
  wedding: boolean;
  /** Wedding guests under 6 attending without a seat (always 0 for other events). */
  noSeat: number;
  /** People counted toward the plan limit (attending, minus wedding guests under 6). */
  counted: number;
  /** Weddings, christenings, engagements: attending under-6s take no paid package seat (plan limit unaffected except on weddings). */
  under6Rule: boolean;
  /** Attending guests under 6 left out of the package's seats and price. */
  pkgNoSeat: number;
};

export const isKid = (a: AgeGroup) => KID_GROUPS.includes(a);

// Legacy 0-3 guests on a wedding are under 6 too, so the no-seat rule covers them.
const noSeatAt = (a: AgeGroup, wedding: boolean) => wedding && (a === NO_SEAT || a === "child0_3");

/** wedding: only weddings let under-6s go without a seat; elsewhere (e.g. a wedding later retyped) they count.
 *  christening: christening/engagement (pkgUnder6): under-6s go without a paid package seat only; they still count toward the plan limit. */
export function guestStats(rows: GuestRow[], wedding: boolean, christening = false): GuestStats {
  const byStatus = { yes: 0, no: 0, pending: 0 };
  const ages = { yes: zero(), no: zero(), pending: zero() };
  for (const r of rows) {
    byStatus[r.status]++;
    ages[r.status][r.ageGroup]++;
  }
  const adultsYes = ages.yes.adult + ages.yes.teen11;
  const kidsYes = ages.yes.child0_3 + ages.yes.child4_10 + ages.yes.under6 + ages.yes.child6_10;
  const noSeat = wedding ? ages.yes.under6 + ages.yes.child0_3 : 0;
  const under6Rule = wedding || christening;
  // Legacy christening/engagement replies: 0-3 is under 6 (free); 4-10 can't be split, so it stays a paid seat.
  const pkgNoSeat = under6Rule ? ages.yes.under6 + ages.yes.child0_3 : 0;
  return { byStatus, ages, adultsYes, kidsYes, wedding, noSeat, counted: byStatus.yes - noSeat, under6Rule, pkgNoSeat };
}

export type PackageResult = {
  adults: number;
  kids: number;
  extraAdults: number;
  extraKids: number;
  mode: NonNullable<PackageSettings["mode"]>;
  /** Seated guests charged in perGuest mode (adults + kids). */
  guests: number;
  extraCost: number;
  total: number;
  /** Places left before the limit (smallest of adults / kids, only for limits that are set). */
  spotsLeft: number | null;
  level: "ok" | "near" | "over";
};

export const packageMode = (p: PackageSettings, wedding: boolean) => p.mode ?? (wedding ? "perGuest" : "fixed");

/** employeesOnly (corporate): every attending person is one employee; no children or kid limits. */
export function calcPackage(stats: GuestStats, p: PackageSettings, employeesOnly = false): PackageResult {
  const a = stats.ages.yes;
  if (employeesOnly) p = { ...p, includedKids: 0, extraKid: 0 };
  const adults = employeesOnly ? stats.byStatus.yes : a.adult + a.teen11;
  // Wedding guests under 6 never take a seat.
  // "0-3 free" is the non-wedding rule; on weddings the no-seat rule already removed them.
  const kids = employeesOnly ? 0 : a.child0_3 + a.child4_10 + a.child6_10 + a.under6 - stats.pkgNoSeat - (p.babiesFree && !stats.under6Rule ? a.child0_3 : 0);

  const extraAdults = p.includedAdults > 0 ? Math.max(0, adults - p.includedAdults) : 0;
  const extraKids = p.includedKids > 0 ? Math.max(0, kids - p.includedKids) : 0;
  // perGuest: everyone seated pays the menu price, the included counts are only limits.
  // fixed: one package price, then extra* for each guest above the included counts.
  const mode = packageMode(p, stats.wedding);
  const guests = adults + kids;
  // Kids center: every child pays (0-3 free via babiesFree), plus the parents' own order; no package limits.
  if (mode === "kidsCenter") {
    return { mode, adults, kids, guests, extraAdults: 0, extraKids: 0, extraCost: 0, total: kids * p.basePrice + (p.parentsOrder ?? 0), spotsLeft: null, level: "ok" };
  }
  const extraCost = mode === "fixed" ? extraAdults * p.extraAdult + extraKids * p.extraKid : 0;

  const lefts = [
    p.includedAdults > 0 ? p.includedAdults - adults : null,
    p.includedKids > 0 ? p.includedKids - kids : null,
  ].filter((x): x is number => x !== null);
  const spotsLeft = lefts.length ? Math.min(...lefts) : null;
  const level = extraAdults + extraKids > 0 ? "over" : spotsLeft !== null && spotsLeft <= 2 ? "near" : "ok";

  return { mode, adults, kids, guests, extraAdults, extraKids, extraCost, total: mode === "perGuest" ? guests * p.basePrice : p.basePrice + extraCost, spotsLeft, level };
}

export function planLimit(plan: PlanId) {
  return planFeatures(plan).limit;
}

/** Attending people beyond the plan's limit. Every reply stays visible; extras such as Excel export lock instead. */
export const seated = (r: GuestRow, wedding: boolean) => r.status === "yes" && !noSeatAt(r.ageGroup, wedding);

export function overLimit(rows: GuestRow[], plan: PlanId, wedding: boolean) {
  return Math.max(0, rows.filter((r) => seated(r, wedding)).length - planLimit(plan));
}
