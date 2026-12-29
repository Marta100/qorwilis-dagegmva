import "server-only";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { ADMIN, AdminFieldError, buildFilter, getPath, nest, parseForm, type AdminCollection } from "./admin-schema";
import { pick, type Locale } from "./config";
import { filesRepo } from "./data/mongo";
import { getStore, storageMode } from "./data/store";
import type { CategoryDoc, EventDoc, Repo, ReviewDoc, UserDoc, VendorDoc } from "./data/types";
import { createEvent, deleteEvent, findUserByEmail, recomputeRating, unusedImages } from "./dataService";
import { toInputs, youtubeId } from "./event-utils";
import { isOwnVideoUrl } from "./upload";
import { IBAN_RE, normalizeIban } from "./validation";
import { normFacebook, normInstagram, normWebsite } from "./vendor-links";

/* Reads and writes for the admin panel, on top of the same store as dataService. Callers check the admin role. */

export type AdminDoc = { _id: string } & Record<string, unknown>;
export const PAGE_SIZE = 20;
const DAY = 86_400_000;

const db = () => getStore();
const repo = (name: AdminCollection) => (name === "files" ? filesRepo() : db()[name]) as unknown as Repo<AdminDoc>;
/** "files" is a MongoDB collection only. */
export const hasCollection = (name: AdminCollection) => name !== "files" || storageMode() === "mongo";
/** Only the fields in the schema: sign-in secrets never leave this module. */
function visible(name: AdminCollection, d: AdminDoc): AdminDoc {
  const keys = new Set(ADMIN[name].fields.map((f) => f.key.split(".")[0]));
  const shown = Object.fromEntries(Object.entries(d).filter(([k]) => keys.has(k)));
  return { ...shown, _id: d._id, ...(name === "files" && { preview: `/files/${d._id}` }) };
}

/** Changes whenever the record does, so an old form can't overwrite newer data. */
export const recordVersion = (name: AdminCollection, d: AdminDoc) => createHash("sha256").update(JSON.stringify(visible(name, d))).digest("hex");

export async function listRecords(name: AdminCollection, get: (param: string) => string) {
  const filter = buildFilter(ADMIN[name].fields, get);
  const total = await repo(name).count(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(get("page"))) || 1));
  const sort: Record<string, 1 | -1> = name === "categories" ? { order: 1, slug: 1 } : { createdAt: -1, _id: 1 };
  const docs = await repo(name).find(filter, { sort, skip: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE });
  return { docs: docs.map((d) => visible(name, d)), total, page, pages, filtered: Object.keys(filter).length };
}

export async function getRecord(name: AdminCollection, id: string) {
  const d = await repo(name).findById(id);
  return d && visible(name, d);
}

export type RefOption = { value: string; label: string; role?: string };

/** Names of the users, events, vendors or categories a field can point to. `ids`: always included. */
// shortcut: lists the newest 500; switch to a search box when a collection outgrows that.
export async function refOptions(ref: string, locale: Locale, ids: string[] = []): Promise<RefOption[]> {
  const r = repo(ref as AdminCollection);
  const docs = await r.find({}, { sort: ref === "categories" ? { order: 1 } : { createdAt: -1 }, limit: 500 });
  const missing = ref === "categories" ? [] : ids.filter((id) => !docs.some((d) => d._id === id));
  if (missing.length) docs.push(...(await r.find({ _id: { $in: missing } })));
  return docs.map((d) => {
    if (ref === "users") return { value: d._id, label: `${d.name} (${d.email})`, role: d.role as string };
    if (ref === "categories") return { value: d.slug as string, label: pick((d as unknown as CategoryDoc).name, locale) || (d.slug as string) };
    return { value: d._id, label: String(d.title ?? d.name) };
  });
}

const CHART_DAYS = 14;

export async function collectionStats(name: AdminCollection) {
  const r = repo(name);
  const { group, fields } = ADMIN[name];
  const values = fields.find((f) => f.key === group)?.options ?? [];
  const now = Date.now();
  const dayOf = (ms: number) => toInputs(new Date(ms).toISOString()).date; // Tbilisi's day
  const days = Array.from({ length: CHART_DAYS }, (_, i) => ({ date: dayOf(now - (CHART_DAYS - 1 - i) * DAY), n: 0 }));
  const [total, recent, newest, groups] = await Promise.all([
    r.count(),
    r.find({ createdAt: { $gte: new Date(now - CHART_DAYS * DAY).toISOString() } }, { only: "createdAt" }),
    r.find({}, { sort: { createdAt: -1 }, limit: 1 }),
    Promise.all(values.map(async (value) => ({ value, n: await r.count({ [group!]: group === "rating" ? Number(value) : value }) }))),
  ]);
  const added = recent.map((d) => Date.parse(d.createdAt as string));
  for (const ms of added) { const day = days.find((d) => d.date === dayOf(ms)); if (day) day.n++; }
  const week = added.filter((ms) => ms >= now - 7 * DAY).length;
  return { name, total, week, days, newest: newest[0]?.createdAt as string | undefined, group, groups };
}

const drop = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const images = (d: AdminDoc | null) => (d ? [d.photoUrl, d.coverUrl, d.url, ...((d.photos as unknown[]) ?? [])].filter((u) => typeof u === "string") : []);

/** Creates (id null) or edits one record. Throws AdminFieldError for a wrong field. `replaced`: photos to delete if nothing shows them. */
export async function saveRecord(name: AdminCollection, id: string | null, fd: FormData, admin: { userId: string; locale: Locale }) {
  const { fields } = ADMIN[name];
  const before = id ? await repo(name).findById(id) : null;
  if (ADMIN[name].viewOnly || (id && !before)) throw new Error("Not found");
  const wrong = (key: string) => new AdminFieldError(key);
  // The owner may have changed the record while this form was open.
  if (before && fd.has("_version") && fd.get("_version") !== recordVersion(name, before)) throw wrong("_version");
  const flat = parseForm(fields, fd, !id);

  // A record can only point to something that exists. Links to businesses deleted since are dropped.
  for (const f of fields) {
    if (!(f.key in flat) || !f.ref) continue;
    const r = repo(f.ref);
    if (f.kind === "refs") {
      const found = await r.find({ _id: { $in: flat[f.key] as string[] } });
      flat[f.key] = (flat[f.key] as string[]).filter((x) => found.some((d) => d._id === x));
    } else if (flat[f.key] !== undefined && !(await r.findOne(f.ref === "categories" ? { slug: flat[f.key] } : { _id: flat[f.key] as string }))) throw wrong(f.key);
  }

  if (name === "users") {
    const { password } = flat;
    delete flat.password;
    const same = await findUserByEmail(flat.email as string);
    if (same && same._id !== id) throw wrong("email");
    if (id && id === admin.userId && flat.role !== "admin") throw wrong("role"); // would lock this admin out
    if (password) {
      const providers = (before as unknown as UserDoc | null)?.providers ?? [];
      Object.assign(flat, { passwordHash: await bcrypt.hash(password as string, 10), providers: [...new Set([...providers, "password"])] });
    }
  }
  if (name === "categories" && !id) {
    const same = await db().categories.findOne({ slug: flat.slug });
    if (same) throw wrong("slug");
  }
  if (name === "vendors") {
    if (flat.owner) {
      const same = await db().vendors.findOne({ owner: flat.owner });
      if (same && same._id !== id) throw wrong("owner"); // one profile per business account
    }
    for (const [key, norm] of [["website", normWebsite], ["facebook", normFacebook], ["instagram", normInstagram]] as const) {
      const v = norm(String(flat[key] ?? ""));
      if (v === null) throw wrong(key);
      flat[key] = v || undefined;
    }
    for (const key of ["phone", "whatsapp", "viber"]) if (!/^[+\d\s()-]*$/.test(String(flat[key] ?? ""))) throw wrong(key);
    if (flat.featured || !flat.featuredRequested) flat.featuredRequested = undefined;
    if (flat.status !== "rejected") flat.rejectReason = undefined;
    flat.updatedAt = new Date().toISOString();
  }
  if (name === "events") {
    const type = flat.type ?? before?.type;
    flat["gift.iban"] = normalizeIban(String(flat["gift.iban"]));
    if (flat["gift.enabled"] && flat["gift.iban"] && !IBAN_RE.test(flat["gift.iban"] as string)) throw wrong("gift.iban");
    if (type === "corporate" && flat["gift.enabled"] && !flat["gift.fee"]) throw wrong("gift.fee");
    if (flat["package.mode"] === "kidsCenter" && type !== "birthday") throw wrong("package.mode");
    const video = flat.videoUrl as string | undefined;
    if (video && video !== before?.videoUrl && !youtubeId(video) && !isOwnVideoUrl(video)) throw wrong("videoUrl");
    if (before && flat.plan !== before.plan) flat.planRequest = undefined;
    if (before && flat.coverUrl !== before.coverUrl) flat.coverCrop = undefined; // framed for the old photo
  }
  if (name === "reviews") {
    flat.rating = Number(flat.rating);
    if (!id) {
      if (await db().reviews.findOne({ vendor: flat.vendor, user: flat.user })) throw wrong("user"); // one review per person
      flat.userName = (await db().users.findById(flat.user as string))!.name;
    }
  }
  if (name === "rsvps") {
    if (id) flat.updatedAt = new Date().toISOString();
    else flat.source = "host";
  }

  const set = nest(flat, before);
  let saved = id;
  if (id) await repo(name).update({ _id: id }, set);
  else if (name === "events") {
    // The usual starting budget and checklist, unless the admin typed their own.
    const e = await createEvent(set.owner as string, set as unknown as EventDoc, admin.locale);
    for (const key of ["budget", "checklist"]) if (!(set[key] as unknown[]).length) delete set[key];
    await db().events.update({ _id: e._id }, drop(set));
    saved = e._id;
  } else {
    const extra = name === "vendors" ? { ratingAvg: 0, ratingCount: 0, isDemo: false } : {};
    saved = (await repo(name).insert({ ...extra, ...drop(set) } as AdminDoc))._id;
  }
  if (name === "reviews") await recomputeRating((before?.vendor ?? flat.vendor) as string);
  const kept = images(set as AdminDoc);
  return { id: saved!, replaced: images(before).filter((u) => !kept.includes(u)) as string[] };
}

async function removeVendor(v: VendorDoc) {
  await db().reviews.remove({ vendor: v._id });
  await db().vendors.remove({ _id: v._id });
  return [v.coverUrl, ...v.photos];
}

async function removeEvent(e: EventDoc) {
  return [e.coverUrl, ...(await deleteEvent(e._id)).map((p) => p.url)];
}

/** Deletes a record and everything that only makes sense with it. Returns photos to delete if nothing shows them, or why it was refused. */
export async function removeRecord(name: AdminCollection, id: string, adminId: string): Promise<{ error: "self" | "inUse" } | { photos: (string | undefined)[] }> {
  const doc = await repo(name).findById(id);
  if (!doc) return { photos: [] };
  if (name === "users") {
    if (id === adminId) return { error: "self" };
    const photos: (string | undefined)[] = [(doc as unknown as UserDoc).photoUrl];
    for (const e of await db().events.find({ owner: id })) photos.push(...(await removeEvent(e)));
    for (const v of await db().vendors.find({ owner: id })) photos.push(...(await removeVendor(v)));
    const reviews = await db().reviews.find({ user: id });
    await db().reviews.remove({ user: id });
    for (const vendor of new Set(reviews.map((r) => r.vendor))) await recomputeRating(vendor);
    await db().users.remove({ _id: id });
    return { photos };
  }
  if (name === "events") return { photos: await removeEvent(doc as unknown as EventDoc) };
  if (name === "vendors") return { photos: await removeVendor(doc as unknown as VendorDoc) };
  if (name === "categories" && (await db().vendors.count({ category: getPath(doc, "slug") }))) return { error: "inUse" };
  // unusedImages leaves out a photo some page still shows.
  if (name === "files" && !(await unusedImages([`/files/${id}`])).length) return { error: "inUse" };
  await repo(name).remove({ _id: id });
  if (name === "reviews") await recomputeRating((doc as unknown as ReviewDoc).vendor);
  return { photos: images(doc) as string[] };
}
