import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "./auth";
import { pkgUnder6 } from "./config";
import { getOwnedEvent, isId, listEvents, listRsvps } from "./dataService";
import { dropAnswered, flattenGuests, guestStats, overLimit, seated } from "./stats";

/** Signed-in host's event; a deleted or someone else's event goes back to the events list. Cached per request so layout and page share it. */
export const loadHostEvent = cache(async (eventId: string) => {
  const s = await requireRole("host");
  if (!isId(eventId)) redirect("/dashboard");
  const event = await getOwnedEvent(s.userId, eventId);
  if (!event) redirect("/dashboard");
  return { session: s, event };
});

export const loadHostEvents = cache(async (userId: string) => listEvents(userId));

/** Guests as one row per person, plus totals and how far the event is over its plan's limit. */
export const loadGuests = cache(async (eventId: string) => {
  const { event } = await loadHostEvent(eventId);
  const all = flattenGuests(dropAnswered(await listRsvps(eventId)));
  const wedding = event.type === "wedding";
  return { rows: all, over: overLimit(all, event.plan, wedding), stats: guestStats(all, wedding, pkgUnder6(event.type)), countedAll: all.filter((r) => seated(r, wedding)).length };
});
