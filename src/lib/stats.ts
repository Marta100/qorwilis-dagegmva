// Pure guest statistics and package math. Used on the server and in client components.
import { KID_GROUPS, PLANS, type AgeGroup, type PlanId, type RsvpStatus } from "./config";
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
const zero = (): AgeCounts => ({ adult: 0, child0_3: 0, child4_10: 0, teen11: 0 });

export type GuestStats = {
  byStatus: Record<RsvpStatus, number>;
  ages: Record<RsvpStatus, AgeCounts>;
  adultsYes: number;
  kidsYes: number;
  /** People counted toward the plan limit ("yes" + "maybe"). */
  counted: number;
};

export const isKid = (a: AgeGroup) => KID_GROUPS.includes(a);

export function guestStats(rows: GuestRow[]): GuestStats {
  const byStatus = { yes: 0, maybe: 0, no: 0 };
  const ages = { yes: zero(), maybe: zero(), no: zero() };
  for (const r of rows) {
    byStatus[r.status]++;
    ages[r.status][r.ageGroup]++;
  }
  const adultsYes = ages.yes.adult + ages.yes.teen11;
  const kidsYes = ages.yes.child0_3 + ages.yes.child4_10;
  return { byStatus, ages, adultsYes, kidsYes, counted: byStatus.yes + byStatus.maybe };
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

export function calcPackage(stats: GuestStats, p: PackageSettings, includeMaybe = p.includeMaybe): PackageResult {
  const sum = (s: RsvpStatus[], f: (a: AgeCounts) => number) => s.reduce((n, k) => n + f(stats.ages[k]), 0);
  const statuses: RsvpStatus[] = includeMaybe ? ["yes", "maybe"] : ["yes"];
  const adults = sum(statuses, (a) => a.adult + a.teen11);
  const kids = sum(statuses, (a) => (p.babiesFree ? 0 : a.child0_3) + a.child4_10);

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

/** On the free plan the host sees only the first N counted people (yes + maybe). Declined guests are always shown. */
export function visibleRows(rows: GuestRow[], plan: PlanId) {
  const limit = planLimit(plan);
  if (!Number.isFinite(limit)) return { rows, hidden: 0 };
  let counted = 0;
  let hidden = 0;
  const out: GuestRow[] = [];
  for (const r of [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    if (r.status === "no") out.push(r);
    else if (counted < limit) {
      counted++;
      out.push(r);
    } else hidden++;
  }
  return { rows: out, hidden };
}
