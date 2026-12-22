"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getEvent, getRsvpByDevice, isId, upsertGuestRsvp } from "@/lib/dataService";
import { AGE_GROUPS, MAX_EXTRA_GUESTS, NO_SEAT, RSVP_STATUSES, pkgUnder6, type AgeGroup, type RsvpStatus } from "@/lib/config";
import { isHardNameError, normalizeName, validateFullName, validateMemberName, type NameError } from "@/lib/validation";

export type RsvpPayload = {
  deviceId: string;
  name: string;
  ageGroup: AgeGroup;
  status: RsvpStatus;
  members: { name: string; ageGroup: AgeGroup }[];
  note: string;
};

export type RsvpResult =
  | { ok: true; updated: boolean }
  | { ok: false; error: "closed" | "invalid" | "notFound"; nameError?: NameError; memberErrors?: (NameError | null)[] };

const schema = z.object({
  // Random id the browser keeps in localStorage.
  deviceId: z.string().regex(/^[a-f0-9]{32}$/),
  name: z.string().max(80),
  ageGroup: z.enum(AGE_GROUPS),
  status: z.enum(RSVP_STATUSES),
  members: z.array(z.object({ name: z.string().max(80), ageGroup: z.enum(AGE_GROUPS) })).max(MAX_EXTRA_GUESTS),
  note: z.string().max(500),
});

/** Public: guests answer the invitation. A second answer from the same device replaces the first. */
export async function submitRsvp(eventId: string, payload: RsvpPayload): Promise<RsvpResult> {
  if (!isId(eventId)) return { ok: false, error: "notFound" };
  const event = await getEvent(eventId);
  if (!event) return { ok: false, error: "notFound" };
  if (event.rsvpDeadline && new Date(event.rsvpDeadline).getTime() < Date.now()) return { ok: false, error: "closed" };

  const parsed = schema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const d = parsed.data;
  const wedding = event.type === "wedding";
  // Wedding-style age groups (under 6 / 6-10) are only offered on weddings, christenings and engagements.
  if (!wedding && !pkgUnder6(event.type) && [d.ageGroup, ...d.members.map((m) => m.ageGroup)].some((a) => a === NO_SEAT || a === "child6_10")) return { ok: false, error: "invalid" };
  // Adults-only wedding: the form offers no age choice, so everyone is an adult.
  // Corporate: one employee per answer, always an adult.
  const corporate = event.type === "corporate";
  const age = (a: AgeGroup): AgeGroup => ((wedding && event.adultsOnly) || corporate ? "adult" : a);

  // Same checks as the form, repeated on the server.
  const nameError = validateFullName(d.name);
  const members = d.status === "no" || corporate ? [] : d.members;
  const memberErrors = members.map((m) => validateMemberName(m.name));
  if (isHardNameError(nameError) || memberErrors.some(isHardNameError)) return { ok: false, error: "invalid", nameError: nameError ?? undefined, memberErrors };

  const result = await upsertGuestRsvp(eventId, d.deviceId, {
    name: normalizeName(d.name),
    ageGroup: age(d.ageGroup),
    status: d.status,
    members: members.map((m) => ({ name: normalizeName(m.name), ageGroup: age(m.ageGroup) })),
    note: d.note.trim() || undefined,
  });
  revalidatePath(`/dashboard/${eventId}`, "layout");
  return { ok: true, updated: result.updated };
}

/** Public: returns this device's earlier answer, so the guest can see and change it. */
export async function loadMyRsvp(eventId: string, deviceId: string) {
  if (!isId(eventId) || !/^[a-f0-9]{32}$/.test(deviceId)) return null;
  const r = await getRsvpByDevice(eventId, deviceId);
  if (!r) return null;
  return { name: r.name, ageGroup: r.ageGroup, status: r.status, members: r.members, note: r.note ?? "" };
}
