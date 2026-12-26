"use server";
import { revalidatePath } from "next/cache";
import { isOwnVideoUrl } from "@/lib/upload";
import { normTime, youtubeId } from "@/lib/event-utils";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import {
  addHostGuest,
  createEvent,
  deleteEvent,
  deletePhoto,
  deleteRsvp,
  getOwnedEvent,
  getVendor,
  isId,
  newId,
  requestPlan,
  toggleSelectedVendor,
  updateEvent,
  unusedImages,
  updateRsvp,
} from "@/lib/dataService";
import { deleteImages } from "@/lib/upload";
import { AGE_GROUPS, BANKS, ageGroupsFor, EVENT_TYPES, GUEST_STATUSES, PLAN_IDS, TEMPLATES, TEMPLATES_BY_TYPE, type PlanId, planFeatures } from "@/lib/config";
import { getI18n } from "@/lib/i18n/server";
import { IBAN_RE, isHardNameError, normalizeIban, normalizeName, validateMemberName } from "@/lib/validation";
import type { EventDoc, PackageSettings } from "@/lib/data/types";
import type { FormState } from "./auth";

/** Signed-in host who owns the event, or throws. */
async function own(eventId: string) {
  const s = await assertRole("host");
  if (!isId(eventId)) throw new Error("Not found");
  const event = await getOwnedEvent(s.userId, eventId);
  if (!event) throw new Error("Not found");
  return { s, event };
}

const refresh = (eventId: string) => revalidatePath(`/dashboard/${eventId}`, "layout");

/** "2027-06-12" + "15:00" in Tbilisi time → ISO string. */
function tbilisi(date: string, time = "12:00") {
  return new Date(`${date}T${time || "12:00"}:00+04:00`).toISOString();
}

/** The posted time as "HH:MM" ("18.00", "1800", "9:30" accepted); anything else is left for the schema to reject. */
const timeField = (fd: FormData) => {
  const v = String(fd.get("time") ?? "");
  return normTime(v) || v.trim();
};

const optUrl = z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500)]);
const optLocalOrUrl = z.union([z.literal(""), z.string().regex(/^\/(files|mock)\/[\w.-]+$/), z.url({ protocol: /^https$/ }).max(500)]);

export async function createEventAction(_: FormState, formData: FormData): Promise<FormState> {
  const s = await assertRole("host");
  const { t, locale } = await getI18n();
  const parsed = z
    .object({
      type: z.enum(EVENT_TYPES),
      title: z.string().trim().min(2, t.event.titleRequired).max(120),
      hosts: z.string().trim().max(120),
      date: z.iso.date(t.event.dateRequired),
      time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
      locationName: z.string().trim().max(160),
    })
    .safeParse({ ...Object.fromEntries(formData), time: timeField(formData) });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? t.common.error };
  const d = parsed.data;
  const e = await createEvent(s.userId, { type: d.type, title: d.title, hosts: d.hosts, date: tbilisi(d.date, d.time), locationName: d.locationName }, locale);
  redirect(`/dashboard/${e._id}/details?new=1`);
}

export async function saveEventDetails(eventId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { event } = await own(eventId);
  const { t } = await getI18n();
  // Disabled or unchecked inputs are not sent by the browser: start from empty values.
  const raw = {
    address: "", mapUrl: "", message: "", colors: "{}", coverUrl: "", coverCrop: "", videoUrl: "", rsvpDeadline: "", timeline: "[]",
    giftTitle: "", giftIban: "", giftHolder: "", giftFee: "", hosts: "", locationName: "",
    ...Object.fromEntries(formData),
    time: timeField(formData),
  };
  const parsed = z
    .object({
      title: z.string().trim().min(2, t.event.titleRequired).max(120),
      hosts: z.string().trim().max(120),
      date: z.iso.date(t.event.dateRequired),
      time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
      locationName: z.string().trim().max(160),
      address: z.string().trim().max(200),
      mapUrl: optUrl,
      message: z.string().trim().max(1500),
      template: z.enum(TEMPLATES),
      colors: z.string().max(200),
      coverUrl: optLocalOrUrl,
      coverCrop: z.string().max(200),
      videoUrl: z.string().max(500),
      rsvpDeadline: z.iso.date().or(z.literal("")),
      timeline: z.string().max(10_000),
      giftEnabled: z.enum(["on"]).optional(),
      adultsOnly: z.enum(["on"]).optional(),
      envelope: z.enum(["on"]).optional(),
      giftTitle: z.string().trim().max(80),
      giftBank: z.enum(BANKS),
      giftIban: z.string().max(40),
      giftHolder: z.string().trim().max(120),
      giftFee: z.string().trim().max(12),
    })
    .safeParse(raw);
  if (!parsed.success) return { error: t.event.invalidField + " " + (parsed.error.issues[0]?.path.join(".") ?? "") };
  const d = parsed.data;

  let timeline: EventDoc["timeline"];
  try {
    timeline = z
      .array(z.object({ time: z.string().max(10), title: z.string().trim().max(120), place: z.string().trim().max(120).optional() }))
      .max(20)
      .parse(JSON.parse(d.timeline || "[]"))
      .filter((i) => i.title)
      .map((i) => ({ ...i, time: normTime(i.time) || i.time }));
  } catch {
    return { error: t.common.error };
  }

  let coverCrop: EventDoc["coverCrop"];
  try {
    coverCrop = d.coverUrl && d.coverCrop
      ? z.object({
          x: z.number().min(0).max(100),
          y: z.number().min(0).max(100),
          scale: z.number().min(1).max(3),
          rotate: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
        }).parse(JSON.parse(d.coverCrop))
      : undefined;
  } catch {
    return { error: t.event.invalidField + " coverCrop" };
  }

  let colors: EventDoc["colors"];
  try {
    const hex = z.string().regex(/^#[0-9a-f]{6}$/i).optional();
    const picked = z.object({ primary: hex, accent: hex, surface: hex }).parse(JSON.parse(d.colors));
    colors = Object.keys(picked).length ? picked : undefined;
  } catch {
    return { error: t.event.invalidField + " colors" };
  }

  // Video: our own upload or a YouTube link, nothing else.
  if (d.videoUrl && !youtubeId(d.videoUrl) && !isOwnVideoUrl(d.videoUrl)) return { error: t.event.videoInvalid };

  const iban = normalizeIban(d.giftIban);
  if (d.giftEnabled && iban && !IBAN_RE.test(iban)) return { error: t.event.ibanInvalid };
  // Corporate: "employees pay" needs a fee per employee; otherwise the company covers everything.
  const corporate = event.type === "corporate";
  const fee = Number(d.giftFee.replace(",", "."));
  if (corporate && d.giftEnabled && !(fee > 0 && fee <= 100_000)) return { error: t.event.corpFeeRequired };

  // The type is fixed after creation; any "type" sent with the form is ignored.
  const wedding = event.type === "wedding";
  await updateEvent(eventId, {
    title: d.title,
    hosts: d.hosts,
    date: tbilisi(d.date, d.time),
    locationName: d.locationName,
    address: d.address || undefined,
    mapUrl: d.mapUrl || undefined,
    message: d.message || undefined,
    // Only designs offered for this type, or the one the event already has.
    template: d.template === event.template || TEMPLATES_BY_TYPE[event.type].includes(d.template) ? d.template : "classic",
    colors,
    envelope: d.envelope ? undefined : false,
    coverUrl: d.coverUrl || undefined,
    coverCrop,
    // Video is a paid-plan feature.
    videoUrl: planFeatures(event.plan).pro ? d.videoUrl || undefined : event.videoUrl,
    rsvpDeadline: d.rsvpDeadline ? tbilisi(d.rsvpDeadline, "23:59") : undefined,
    timeline,
    adultsOnly: wedding && !!d.adultsOnly,
    gift: corporate
      ? { enabled: !!d.giftEnabled, bank: d.giftBank, iban, holder: d.giftHolder, fee: d.giftEnabled ? fee : undefined }
      : { enabled: !!d.giftEnabled, title: d.giftTitle || undefined, bank: d.giftBank, iban, holder: d.giftHolder },
  });
  // The replaced cover has no other way to be removed.
  if (event.coverUrl && event.coverUrl !== d.coverUrl) after(async () => deleteImages(await unusedImages([event.coverUrl])));
  refresh(eventId);
  revalidatePath(`/invite/${eventId}`);
  return { ok: true };
}

export async function deleteEventAction(eventId: string) {
  const { event } = await own(eventId);
  const photos = await deleteEvent(eventId);
  after(async () => deleteImages([...photos.map((p) => p.url), ...(await unusedImages([event.coverUrl]))]));
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

const packageSchema = z.object({
  mode: z.enum(["perGuest", "fixed", "kidsCenter"]).optional(),
  basePrice: z.number().min(0).max(10_000_000),
  parentsOrder: z.number().min(0).max(1_000_000).optional(),
  includedAdults: z.number().int().min(0).max(100_000),
  includedKids: z.number().int().min(0).max(100_000),
  extraAdult: z.number().min(0).max(1_000_000),
  extraKid: z.number().min(0).max(1_000_000),
  babiesFree: z.boolean(),
});

export async function savePackage(eventId: string, settings: PackageSettings) {
  const { event } = await own(eventId);
  const parsed = packageSchema.safeParse(settings);
  if (!parsed.success) return { ok: false };
  // The entertainment-center mode is offered for birthdays only.
  if (parsed.data.mode === "kidsCenter" && event.type !== "birthday") return { ok: false };
  await updateEvent(eventId, { package: parsed.data });
  refresh(eventId);
  return { ok: true };
}

// ---------- Guests (host side) ----------

export async function addGuestAction(eventId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { event } = await own(eventId);
  const { t } = await getI18n();
  const parsed = z
    .object({
      name: z.string().max(80),
      group: z.string().trim().max(80),
      ageGroup: z.enum(AGE_GROUPS),
      status: z.enum(GUEST_STATUSES),
      note: z.string().trim().max(500),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t.common.error };
  // Wedding-only age groups stay on weddings (under 6 is left out of the plan limit).
  if (event.type !== "wedding" && !ageGroupsFor(event.type).includes(parsed.data.ageGroup)) return { error: t.common.error };
  const nameError = validateMemberName(parsed.data.name);
  if (nameError && isHardNameError(nameError)) return { error: t.rsvp.errors[nameError] };
  await addHostGuest(eventId, {
    name: normalizeName(parsed.data.name),
    group: parsed.data.group || undefined,
    ageGroup: parsed.data.ageGroup,
    status: parsed.data.status,
    members: [],
    note: parsed.data.note || undefined,
  });
  refresh(eventId);
  return { ok: true };
}

export async function setGuestStatus(eventId: string, rsvpId: string, status: string) {
  await own(eventId);
  const st = z.enum(GUEST_STATUSES).safeParse(status);
  if (!st.success) return { ok: false };
  if (!isId(rsvpId)) return { ok: false };
  await updateRsvp(eventId, rsvpId, { status: st.data });
  refresh(eventId);
  return { ok: true };
}

export async function setExpectedGuests(eventId: string, n: number) {
  await own(eventId);
  const parsed = z.number().int().min(0).max(100_000).safeParse(n);
  if (!parsed.success) return { ok: false };
  await updateEvent(eventId, { expectedGuests: parsed.data });
  refresh(eventId);
  return { ok: true };
}

export async function deleteGuest(eventId: string, rsvpId: string) {
  await own(eventId);
  if (!isId(rsvpId)) return { ok: false };
  await deleteRsvp(eventId, rsvpId);
  refresh(eventId);
  return { ok: true };
}

// ---------- Services, plan ----------

export async function toggleEventVendor(eventId: string, vendorId: string) {
  const { event } = await own(eventId);
  const vendor = isId(vendorId) ? await getVendor(vendorId) : null;
  // A vendor that lost approval can still be taken off the list, but not added.
  if (!vendor || (vendor.status !== "approved" && !event.selectedVendors.includes(vendorId))) return { ok: false };
  await toggleSelectedVendor(eventId, vendorId);
  refresh(eventId);
  revalidatePath(`/vendors/${vendorId}`);
  return { ok: true };
}

export async function requestPlanAction(eventId: string, plan: PlanId | null) {
  await own(eventId);
  if (plan !== null && (!PLAN_IDS.includes(plan) || plan === "free")) return;
  await requestPlan(eventId, plan);
  refresh(eventId);
}

// ---------- Budget & checklist ----------

export async function addBudgetItem(eventId: string, formData: FormData) {
  const { event } = await own(eventId);
  const title = String(formData.get("title") ?? "").trim().slice(0, 100);
  if (!title) return;
  await updateEvent(eventId, {
    budget: [...event.budget, { _id: newId(), title, planned: budgetAmount(formData.get("planned")), spent: 0 }],
  });
  refresh(eventId);
}

/** Amounts stay between 0 and 10,000,000 ₾. */
const budgetAmount = (v: unknown) => Math.max(0, Math.min(10_000_000, Number(v) || 0));

export async function updateBudgetItem(eventId: string, itemId: string, field: "planned" | "spent", value: number) {
  const { event } = await own(eventId);
  const v = budgetAmount(value);
  await updateEvent(eventId, { budget: event.budget.map((b) => (b._id === itemId ? { ...b, [field]: v } : b)) });
  refresh(eventId);
  return { ok: true };
}

export async function deleteBudgetItem(eventId: string, itemId: string) {
  const { event } = await own(eventId);
  await updateEvent(eventId, { budget: event.budget.filter((b) => b._id !== itemId) });
  refresh(eventId);
  return { ok: true };
}

export async function addTask(eventId: string, formData: FormData) {
  const { event } = await own(eventId);
  const title = String(formData.get("title") ?? "").trim().slice(0, 160);
  if (!title) return;
  const monthsBefore = Math.max(0, Math.min(24, Number(formData.get("monthsBefore")) || 0));
  await updateEvent(eventId, { checklist: [...event.checklist, { _id: newId(), title, monthsBefore, done: false }] });
  refresh(eventId);
}

export async function toggleTask(eventId: string, taskId: string) {
  const { event } = await own(eventId);
  await updateEvent(eventId, { checklist: event.checklist.map((c) => (c._id === taskId ? { ...c, done: !c.done } : c)) });
  refresh(eventId);
  return { ok: true };
}

export async function deleteTask(eventId: string, taskId: string) {
  const { event } = await own(eventId);
  await updateEvent(eventId, { checklist: event.checklist.filter((c) => c._id !== taskId) });
  refresh(eventId);
  return { ok: true };
}

// ---------- Album ----------

export async function deletePhotoAction(eventId: string, photoId: string) {
  await own(eventId);
  if (!isId(photoId)) return { ok: false };
  const p = await deletePhoto(eventId, photoId);
  if (p) after(() => deleteImages([p.url]));
  refresh(eventId);
  return { ok: true };
}
