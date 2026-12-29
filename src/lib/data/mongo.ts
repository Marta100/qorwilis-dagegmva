import { MongoClient, type Db, type Document } from "mongodb";
import seed from "../../../data/data.json";
import type { CollectionName, Collections, Filter, Repo, Store } from "./types";
import { newId } from "./util";

/*
 * MongoDB adapter, used when MONGODB_URI is set. Same Repo interface as the JSON store:
 * ids stay 24-char hex strings (stored as string _id), dates stay ISO strings.
 * On first connect it creates the unique email index and adds the service categories from data.json.
 */

const g = globalThis as unknown as { _mongo?: Promise<Db> };

function connect(): Promise<Db> {
  // One client per server instance, reused across requests and hot reloads.
  g._mongo ??= (async () => {
    const client = new MongoClient(process.env.MONGODB_URI!);
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || "gvewvie");
    await db.collection("users").createIndex({ email: 1 }, { unique: true });
    await db.collection("rsvps").createIndex({ event: 1 });
    await db.collection("photos").createIndex({ event: 1 });
    await db.collection("events").createIndex({ owner: 1 });
    const categories = (seed as { categories?: Document[] }).categories ?? [];
    if (categories.length && !(await db.collection("categories").countDocuments({}, { limit: 1 }))) {
      await db.collection("categories").insertMany(categories, { ordered: false }).catch(() => undefined);
    }
    return db;
  })().catch((e) => {
    g._mongo = undefined; // retry on the next request instead of caching the failure
    throw e;
  });
  return g._mongo;
}

/** The JSON store treats every $regex as case-insensitive and skips undefined conditions; match that. */
function query(filter: object = {}): Document {
  const q: Document = {};
  for (const [k, cond] of Object.entries(filter)) {
    if (cond === undefined) continue;
    q[k] = cond && typeof cond === "object" && "$regex" in cond ? { ...cond, $options: "i" } : cond;
  }
  return q;
}

function repo<K extends CollectionName>(name: K, projection?: Document): Repo<Collections[K]> {
  type T = Collections[K];
  const col = async () => (await connect()).collection<Document>(name);
  return {
    async find(filter, opts) {
      let cur = (await col()).find(query(filter), { projection: opts?.only ? { [opts.only]: 1 } : projection });
      if (opts?.sort) cur = cur.sort(opts.sort as Document);
      if (opts?.skip) cur = cur.skip(opts.skip);
      if (opts?.limit) cur = cur.limit(opts.limit);
      return (await cur.toArray()) as unknown as T[];
    },
    async findOne(filter) {
      return (await (await col()).findOne(query(filter))) as T | null;
    },
    async findById(id) {
      return (await (await col()).findOne({ _id: id as never }, { projection })) as T | null;
    },
    async count(filter) {
      return (await col()).countDocuments(query(filter));
    },
    async insert(doc) {
      const full = { ...doc, _id: doc._id ?? newId(), createdAt: doc.createdAt ?? new Date().toISOString() };
      // The driver would store an undefined field as null; the JSON store leaves it out.
      for (const k of Object.keys(full) as (keyof typeof full)[]) if (full[k] === undefined) delete full[k];
      await (await col()).insertOne(full as Document);
      return full as T;
    },
    async update(filter, set) {
      const $set: Document = {};
      const $unset: Document = {};
      for (const [k, v] of Object.entries(set)) (v === undefined ? $unset : $set)[k] = v === undefined ? "" : v;
      const ops: Document = {};
      if (Object.keys($set).length) ops.$set = $set;
      if (Object.keys($unset).length) ops.$unset = $unset;
      if (!Object.keys(ops).length) return (await col()).countDocuments(query(filter));
      return (await (await col()).updateMany(query(filter as Filter<T>), ops)).matchedCount;
    },
    async remove(filter) {
      return (await (await col()).deleteMany(query(filter))).deletedCount;
    },
  };
}

export function mongoStore(): Store {
  return {
    users: repo("users"),
    categories: repo("categories"),
    vendors: repo("vendors"),
    reviews: repo("reviews"),
    events: repo("events"),
    rsvps: repo("rsvps"),
    photos: repo("photos"),
  };
}

/** Uploaded photos when there's no Cloudinary: { _id: file name, type, size, data, createdAt }. */
export async function mongoFiles() {
  return (await connect()).collection<{ _id: string; type: string; size: number; data: Buffer; createdAt: string }>("files");
}

/** The same collection for the admin panel, without the photo bytes. */
export function filesRepo() {
  return repo("files" as "photos", { data: 0 });
}

/** True for MongoDB's duplicate-key error (e.g. an email that is already registered). */
export function isDuplicateKey(e: unknown) {
  return (e as { code?: number })?.code === 11000;
}
