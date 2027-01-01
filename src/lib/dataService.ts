import "server-only";
import { randomBytes } from "node:crypto";
import { getStore } from "./data/store";
import { escapeRegex, newId } from "./data/util";
import type {
  CategoryDoc,
  EventDoc,
  Filter,
  NewDoc,
  PhotoDoc,
  ReviewDoc,
  Role,
  RsvpDoc,
  RsvpMember,
  UserDoc,
  VendorDoc,
} from "./data/types";
import { PHOTO_DAYS, type AgeGroup, type EventType, type GuestStatus, type Locale, type PlanId } from "./config";
import { defaultBudget, defaultChecklist } from "./defaults";
import { imageId } from "./upload";

/*
 * The only module the app uses to read and write data.
 * Pages, server actions and route handlers call these functions; none of them touch storage directly.
 * To move to MongoDB, replace getStore() in ./data/store.ts with a MongoDB-backed implementation.
 */

export type { CategoryDoc, EventDoc, PhotoDoc, ReviewDoc, RsvpDoc, RsvpMember, UserDoc, VendorDoc };
export { isId, newId } from "./data/util";

const db = () => getStore();
const now = () => new Date().toISOString();

// ---------------- Users ----------------

export function getUser(id: string) {
  return db().users.findById(id);
}

export function findUserByEmail(email: string) {
  return db().users.findOne({ email: email.trim().toLowerCase() });
}

export function createUser(input: { name: string; email: string; passwordHash: string; role: Role }) {
  return db().users.insert({
    name: input.name,
    email: input.email.trim().toLowerCase(),
    passwordHash: input.passwordHash,
    role: input.role,
    providers: ["password"],
    favorites: [],
  });
}

export function findUserByGoogleId(googleId: string) {
  return db().users.findOne({ googleId });
}

export function createGoogleUser(input: { name: string; email: string; googleId: string; role: Role }) {
  return db().users.insert({ ...input, providers: ["google"], favorites: [] });
}

export function getUsersByIds(ids: string[]) {
  return db().users.find({ _id: { $in: ids } });
}

export async function setUserPhoto(userId: string, photoUrl: string | undefined) {
  await db().users.update({ _id: userId }, { photoUrl });
}

export async function toggleFavorite(userId: string, vendorId: string) {
  const user = await getUser(userId);
  if (!user) return;
  const favorites = user.favorites.includes(vendorId)
    ? user.favorites.filter((f) => f !== vendorId)
    : [...user.favorites, vendorId];
  await db().users.update({ _id: userId }, { favorites });
}

// ---------------- Categories ----------------

export function listCategories(): Promise<CategoryDoc[]> {
  return db().categories.find({}, { sort: { order: 1, slug: 1 } });
}

export async function upsertCategory(c: Pick<CategoryDoc, "slug" | "icon" | "name">) {
  const s = db().categories;
  if (await s.findOne({ slug: c.slug })) await s.update({ slug: c.slug }, { icon: c.icon, name: c.name });
  else await s.insert({ ...c, order: 100 });
}

// ---------------- Vendors ----------------

export type VendorFilters = {
  category?: string;
  city?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
};

export function searchVendors(f: VendorFilters): Promise<VendorDoc[]> {
  const filter: Filter<VendorDoc> = { status: "approved", category: f.category, city: f.city };
  if (f.q) filter.name = { $regex: escapeRegex(f.q.slice(0, 80)) };
  if (f.minPrice != null || f.maxPrice != null) {
    filter.priceFrom = {
      ...(f.minPrice != null ? { $gte: f.minPrice } : {}),
      ...(f.maxPrice != null ? { $lte: f.maxPrice } : {}),
    };
  }
  if (f.guests != null) filter.capacity = { $gte: f.guests };
  return db().vendors.find(filter, { sort: { featured: -1, ratingAvg: -1, createdAt: -1 }, limit: 60 });
}

export function featuredVendors(limit = 6) {
  return db().vendors.find({ status: "approved" }, { sort: { featured: -1, ratingAvg: -1 }, limit });
}

export function getVendor(id: string) {
  return db().vendors.findById(id);
}

export function getVendorByOwner(ownerId: string) {
  return db().vendors.findOne({ owner: ownerId });
}

export function getVendorsByIds(ids: string[]) {
  return ids.length ? db().vendors.find({ _id: { $in: ids } }) : Promise.resolve([]);
}

export type VendorProfileInput = Pick<
  VendorDoc,
  | "name" | "category" | "city" | "priceFrom" | "priceTo" | "capacity" | "short" | "description" | "coverUrl"
  | "photos" | "services" | "address" | "mapUrl" | "phone" | "whatsapp" | "viber" | "instagram" | "website" | "facebook"
>;

/** Saves a vendor's own profile. Every change goes back to admin review. */
export async function saveVendorProfile(ownerId: string, input: VendorProfileInput) {
  const fields = { ...input, status: "pending" as const, rejectReason: undefined, updatedAt: now() };
  const existing = await getVendorByOwner(ownerId);
  if (existing) await db().vendors.update({ _id: existing._id }, fields);
  else
    await db().vendors.insert({ ...fields, owner: ownerId, featured: false, ratingAvg: 0, ratingCount: 0, isDemo: false });
}

export async function requestFeatured(ownerId: string, requested: boolean) {
  await db().vendors.update({ owner: ownerId }, { featuredRequested: requested || undefined });
}

export function listVendorsByStatus(status: VendorDoc["status"] | { $ne: VendorDoc["status"] }) {
  return db().vendors.find({ status }, { sort: { updatedAt: 1, createdAt: -1 }, limit: 200 });
}

export function listFeaturedRequests() {
  return db().vendors.find({ featuredRequested: true });
}

export async function setVendorStatus(id: string, status: "approved" | "rejected", reason?: string) {
  await db().vendors.update({ _id: id }, { status, rejectReason: status === "rejected" ? reason : undefined });
}

export async function setVendorFeatured(id: string, featured: boolean) {
  await db().vendors.update({ _id: id }, { featured, featuredRequested: undefined });
}

// ---------------- Reviews ----------------

export function listReviews(vendorId: string) {
  return db().reviews.find({ vendor: vendorId, hidden: false }, { sort: { createdAt: -1 }, limit: 50 });
}

export function listRecentReviews(limit = 50) {
  return db().reviews.find({}, { sort: { createdAt: -1 }, limit });
}

export async function recomputeRating(vendorId: string) {
  const reviews = await db().reviews.find({ vendor: vendorId, hidden: false });
  const count = reviews.length;
  const avg = count ? reviews.reduce((n, r) => n + r.rating, 0) / count : 0;
  await db().vendors.update({ _id: vendorId }, { ratingAvg: avg, ratingCount: count });
}

export async function upsertReview(vendorId: string, user: { id: string; name: string }, rating: number, text: string) {
  const existing = await db().reviews.findOne({ vendor: vendorId, user: user.id });
  if (existing) await db().reviews.update({ _id: existing._id }, { rating, text, userName: user.name });
  else await db().reviews.insert({ vendor: vendorId, user: user.id, userName: user.name, rating, text, hidden: false });
  await recomputeRating(vendorId);
}

export async function setReviewHidden(id: string, hidden: boolean) {
  const r = await db().reviews.findById(id);
  if (!r) return;
  await db().reviews.update({ _id: id }, { hidden });
  await recomputeRating(r.vendor);
}

// ---------------- Events ----------------

export function listEvents(ownerId: string) {
  return db().events.find({ owner: ownerId }, { sort: { date: 1 } });
}

export function listAllEvents(limit = 200) {
  return db().events.find({}, { sort: { createdAt: -1 }, limit });
}

export function getEvent(id: string) {
  return db().events.findById(id);
}

/** Returns the event only if it belongs to the given user. */
export async function getOwnedEvent(ownerId: string, id: string) {
  const e = await getEvent(id);
  return e && e.owner === ownerId ? e : null;
}

export function getEventBySummaryToken(token: string) {
  return db().events.findOne({ summaryToken: token });
}

export type NewEventInput = Pick<EventDoc, "type" | "title" | "hosts" | "date" | "locationName">;

export function createEvent(ownerId: string, input: NewEventInput, locale: Locale) {
  const doc: NewDoc<EventDoc> = {
    ...input,
    owner: ownerId,
    timeline: [],
    template: input.type === "birthday" ? "kids" : input.type === "wedding" ? "georgian" : "classic",
    // Corporate parties rarely collect gifts: the fund starts switched off.
    gift: { enabled: input.type !== "corporate", bank: "tbc", iban: "", holder: "" },
    package: { basePrice: 0, includedAdults: 0, includedKids: 0, extraAdult: 0, extraKid: 0, babiesFree: true },
    plan: "free",
    selectedVendors: [],
    budget: defaultBudget(input.type, locale).map((b) => ({ _id: newId(), ...b })),
    checklist: defaultChecklist(input.type, locale).map((c) => ({ _id: newId(), ...c })),
    summaryToken: randomBytes(12).toString("base64url"),
  };
  return db().events.insert(doc);
}

export async function updateEvent(id: string, set: Partial<EventDoc>) {
  await db().events.update({ _id: id }, set);
}

/**
 * Keeps only the photos nothing on the site shows any more. A host may type any photo address as a cover,
 * so replacing one must not delete a photo that belongs to someone else. Compares stored names, not whole addresses.
 */
export async function unusedImages(urls: (string | undefined)[]) {
  const free: string[] = [];
  for (const url of new Set(urls)) {
    const id = url && imageId(url);
    if (!id) continue;
    const has = { $regex: escapeRegex(id) };
    const uses = await Promise.all([
      db().events.count({ coverUrl: has }),
      db().vendors.count({ coverUrl: has }),
      db().vendors.count({ photos: has }),
      db().photos.count({ url: has }),
      db().users.count({ photoUrl: has }),
    ]);
    if (uses.every((n) => n === 0)) free.push(url);
  }
  return free;
}

/** Returns the album photos it removed, so the caller can delete their files too. */
export async function deleteEvent(id: string) {
  const photos = await db().photos.find({ event: id });
  await db().rsvps.remove({ event: id });
  await db().photos.remove({ event: id });
  await db().events.remove({ _id: id });
  return photos;
}

export async function toggleSelectedVendor(eventId: string, vendorId: string) {
  const e = await getEvent(eventId);
  if (!e) return;
  const selectedVendors = e.selectedVendors.includes(vendorId)
    ? e.selectedVendors.filter((v) => v !== vendorId)
    : [...e.selectedVendors, vendorId];
  await updateEvent(eventId, { selectedVendors });
}

export async function requestPlan(eventId: string, plan: PlanId | null) {
  await updateEvent(eventId, { planRequest: plan ? { plan, requestedAt: now() } : undefined });
}

export async function setPlan(eventId: string, plan: PlanId) {
  await updateEvent(eventId, { plan, planRequest: undefined });
}

// ---------------- RSVPs ----------------

export function listRsvps(eventId: string) {
  return db().rsvps.find({ event: eventId }, { sort: { createdAt: 1 } });
}

export function getRsvpByDevice(eventId: string, deviceId: string) {
  return db().rsvps.findOne({ event: eventId, deviceId });
}

export type RsvpInput = {
  name: string;
  ageGroup: AgeGroup;
  status: GuestStatus;
  members: RsvpMember[];
  note?: string;
  group?: string;
};

/** One answer per device: a repeated submission from the same device updates the earlier answer. */
export async function upsertGuestRsvp(eventId: string, deviceId: string, input: RsvpInput) {
  const existing = await getRsvpByDevice(eventId, deviceId);
  if (existing) {
    await db().rsvps.update({ _id: existing._id }, { ...input, updatedAt: now() });
    return { id: existing._id, updated: true };
  }
  const doc = await db().rsvps.insert({ ...input, event: eventId, deviceId, source: "guest" });
  return { id: doc._id, updated: false };
}

export function addHostGuest(eventId: string, input: RsvpInput) {
  return db().rsvps.insert({ ...input, event: eventId, source: "host" });
}

export async function updateRsvp(eventId: string, rsvpId: string, set: Partial<Pick<RsvpDoc, "status" | "ageGroup" | "note" | "group">>) {
  await db().rsvps.update({ _id: rsvpId, event: eventId }, { ...set, updatedAt: now() });
}

export async function deleteRsvp(eventId: string, rsvpId: string) {
  await db().rsvps.remove({ _id: rsvpId, event: eventId });
}

// ---------------- Photos ----------------

/** Newest first. `limit` 0 = all of them. */
export function listPhotos(eventId: string, limit = 500) {
  return db().photos.find({ event: eventId }, { sort: { createdAt: -1 }, limit });
}

export function countPhotos(eventId: string) {
  return db().photos.count({ event: eventId });
}

export function addPhoto(eventId: string, url: string, uploaderName?: string) {
  return db().photos.insert({ event: eventId, url, uploaderName });
}

export async function deletePhoto(eventId: string, photoId: string) {
  const p = await db().photos.findOne({ _id: photoId, event: eventId });
  if (p) await db().photos.remove({ _id: photoId });
  return p;
}

/**
 * Takes the uploaded cover and album photos off events whose day (Tbilisi, UTC+4) ended PHOTO_DAYS ago.
 * Returns the ones nothing else shows, so the caller can delete their files. Everything else about the event stays.
 */
export async function expirePhotos(at = Date.now()) {
  const day = 86_400_000, tbilisi = 4 * 3_600_000;
  const today = Math.floor((at + tbilisi) / day) * day - tbilisi;
  const events = await db().events.find({ date: { $lte: new Date(today - PHOTO_DAYS * day - 1).toISOString() } });
  const photos = await db().photos.find({ event: { $in: events.map((e) => e._id) } });
  // imageId: a cover typed in as an outside address was not uploaded here, so it stays.
  const covers = events.filter((e) => e.coverUrl && imageId(e.coverUrl));
  for (const p of photos) await db().photos.remove({ _id: p._id });
  for (const e of covers) await updateEvent(e._id, { coverUrl: undefined, coverCrop: undefined });
  return unusedImages([...photos.map((p) => p.url), ...covers.map((e) => e.coverUrl)]);
}

export type { EventType };
