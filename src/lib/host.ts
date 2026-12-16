import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { requireRole } from "./auth";
import { getOwnedEvent, isId, listEvents, listRsvps } from "./dataService";
import { flattenGuests, guestStats, visibleRows } from "./stats";

/** Signed-in host's event (404 if it isn't theirs). Cached per request so layout and page share it. */
export const loadHostEvent = cache(async (eventId: string) => {
  const s = await requireRole("host");
  if (!isId(eventId)) notFound();
  const event = await getOwnedEvent(s.userId, eventId);
  if (!event) notFound();
  return { session: s, event };
});

export const loadHostEvents = cache(async (userId: string) => listEvents(userId));

/** Guests as one row per person, limited to what the event's plan shows, plus totals. */
export const loadGuests = cache(async (eventId: string) => {
  const { event } = await loadHostEvent(eventId);
  const all = flattenGuests(await listRsvps(eventId));
  const { rows, hidden } = visibleRows(all, event.plan);
  return { rows, hidden, stats: guestStats(rows), countedAll: all.filter((r) => r.status !== "no").length };
});
