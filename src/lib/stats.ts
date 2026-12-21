// Pure guest statistics and package math. Used on the server and in client components.
import { KID_GROUPS, NO_SEAT, PLANS, type AgeGroup, type PlanId, type RsvpStatus } from "./config";
import type { PackageSettings, RsvpDoc } from "./data/types";

export type GuestRow = {
  rsvpId: string;
  name: string;
  /** Family / group tag: the name of the person who answered. */
  group: string;
  isPrimary: boolean;
  status: RsvpStatus;
  ageGroup: AgeGroup;
  note?: string;
  source: RsvpDoc["source"];
  at: string;
  createdAt: string;
};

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
  byStatus: Record<RsvpStatus, number>;
  ages: Record<RsvpStatus, AgeCounts>;
  adultsYes: number;
  kidsYes: number;
  /** Wedding guests under 6 attending without a seat (always 0 for other events). */
  noSeat: number;
  /** People counted toward the plan limit (attending, minus wedding guests under 6). */
  counted: number;
};

export const isKid = (a: AgeGroup) => KID_GROUPS.includes(a);

/** wedding: only weddings let under-6s go without a seat; elsewhere (e.g. a wedding later retyped) they count. */
export function guestStats(rows: GuestRow[], wedding: boolean): GuestStats {
  const byStatus = { yes: 0, no: 0 };
  const ages = { yes: zero(), no: zero() };
  for (const r of rows) {
    byStatus[r.status]++;
    ages[r.status][r.ageGroup]++;
  }
  const adultsYes = ages.yes.adult + ages.yes.teen11;
  const kidsYes = ages.yes.child0_3 + ages.yes.child4_10 + ages.yes.under6 + ages.yes.child6_10;
  const noSeat = wedding ? ages.yes.under6 : 0;
  return { byStatus, ages, adultsYes, kidsYes, noSeat, counted: byStatus.yes - noSeat };
}

export type PackageResult = {
  adults: number;
  kids: number;
  extraAdults: number;
  extraKids: number;
  extraCost: number;
  total: number;
  /** Places left before the limit (smallest of adults / kids, only for limits that are set). */
  spotsLeft: number | null;
  level: "ok" | "near" | "over";
};

export function calcPackage(stats: GuestStats, p: PackageSettings): PackageResult {
  const a = stats.ages.yes;
  const adults = a.adult + a.teen11;
  // Wedding guests under 6 never take a seat.
  const kids = (p.babiesFree ? 0 : a.child0_3) + a.child4_10 + a.child6_10 + a.under6 - stats.noSeat;

  const extraAdults = p.includedAdults > 0 ? Math.max(0, adults - p.includedAdults) : 0;
  const extraKids = p.includedKids > 0 ? Math.max(0, kids - p.includedKids) : 0;
  const extraCost = extraAdults * p.extraAdult + extraKids * p.extraKid;

  const lefts = [
    p.includedAdults > 0 ? p.includedAdults - adults : null,
    p.includedKids > 0 ? p.includedKids - kids : null,
  ].filter((x): x is number => x !== null);
  const spotsLeft = lefts.length ? Math.min(...lefts) : null;
  const level = extraAdults + extraKids > 0 ? "over" : spotsLeft !== null && spotsLeft <= 2 ? "near" : "ok";

  return { adults, kids, extraAdults, extraKids, extraCost, total: p.basePrice + extraCost, spotsLeft, level };
}

export function planLimit(plan: PlanId) {
  return PLANS[plan].limit;
}

/** Attending people beyond the plan's limit. Every reply stays visible; extras such as Excel export lock instead. */
export const seated = (r: GuestRow, wedding: boolean) => r.status !== "no" && !(wedding && r.ageGroup === NO_SEAT);

export function overLimit(rows: GuestRow[], plan: PlanId, wedding: boolean) {
  return Math.max(0, rows.filter((r) => seated(r, wedding)).length - planLimit(plan));
}
