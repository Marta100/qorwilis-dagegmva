import "server-only";
import { PLANS, type Locale, type PlanId } from "./config";
import { getDb, newId, type WeddingDoc } from "./data";
import { defaultBudget, defaultChecklist } from "./defaults";
import { getLocale } from "./i18n/server";

export type WeddingDTO = WeddingDoc;

export function newWedding(owner: string, locale: Locale): Omit<WeddingDoc, "_id" | "createdAt"> {
  return {
    owner,
    partner1: "",
    partner2: "",
    template: "classic",
    schedule: [],
    kulabaEnabled: true,
    plan: "free",
    checklist: defaultChecklist(locale).map((c) => ({ _id: newId(), ...c })),
    budget: defaultBudget(locale).map((b) => ({ _id: newId(), ...b })),
  };
}

/** Loads (or lazily creates) the couple's single wedding. */
export async function getMyWedding(userId: string): Promise<WeddingDTO> {
  const db = await getDb();
  const w = await db.weddings.findOne({ owner: userId });
  if (w) return w;
  return db.weddings.insert(newWedding(userId, await getLocale()));
}

export function isSetUp(w: Pick<WeddingDTO, "partner1" | "partner2" | "date">) {
  return Boolean(w.partner1 && w.partner2 && w.date);
}

export function planLimit(plan: PlanId) {
  return PLANS[plan].limit;
}

/** "YYYY-MM-DD" in Tbilisi time, for <input type="date">. */
export function toDateInput(d?: string | Date) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Tbilisi" });
}

export function fromDateInput(s: string | undefined, endOfDay = false) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined;
  return new Date(`${s}T${endOfDay ? "23:59:59" : "12:00:00"}+04:00`).toISOString();
}

export function rsvpOpen(w: { rsvpDeadline?: string | Date }) {
  return !w.rsvpDeadline || new Date(w.rsvpDeadline).getTime() >= Date.now();
}

export function planRef(weddingId: string) {
  return `KB-${weddingId.slice(-6).toUpperCase()}`;
}
