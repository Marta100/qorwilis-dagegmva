import mongoose from "mongoose";
import { MODELS } from "@/models";
import type { CollectionName, Collections, DB, Filter, Repo } from "./types";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as unknown as { _mongoose?: Cache };
const cache: Cache = g._mongoose ?? (g._mongoose = { conn: null, promise: null });

// Reuses one connection across hot reloads and serverless invocations (Vercel).
export async function connectMongo() {
  if (cache.conn) return cache.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set.");
  cache.promise ??= mongoose.connect(uri, { bufferCommands: false, maxPoolSize: 10 });
  try {
    cache.conn = await cache.promise;
  } catch (e) {
    cache.promise = null;
    throw e;
  }
  return cache.conn;
}

/** ObjectIds → strings, Dates → ISO strings. */
function plain<T>(v: unknown): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Our $regex is always case-insensitive. */
function toMongo(filter: Filter<unknown> = {}) {
  const out: Record<string, unknown> = {};
  for (const [k, c] of Object.entries(filter as Record<string, unknown>)) {
    if (c === undefined) continue;
    if (c && typeof c === "object" && "$regex" in c) out[k] = { ...c, $options: "i" };
    else out[k] = c;
  }
  return out;
}

function repo<K extends CollectionName>(name: K): Repo<Collections[K]> {
  type T = Collections[K];
  const M = MODELS[name];
  return {
    async find(filter, opts) {
      await connectMongo();
      let q = M.find(toMongo(filter));
      if (opts?.sort) q = q.sort(opts.sort as Record<string, 1 | -1>);
      if (opts?.limit) q = q.limit(opts.limit);
      return plain<T[]>(await q.lean());
    },
    async findOne(filter) {
      await connectMongo();
      return plain<T | null>(await M.findOne(toMongo(filter)).lean());
    },
    async findById(id) {
      await connectMongo();
      if (!mongoose.isValidObjectId(id)) return null;
      return plain<T | null>(await M.findById(id).lean());
    },
    async count(filter) {
      await connectMongo();
      return M.countDocuments(toMongo(filter));
    },
    async insert(doc) {
      await connectMongo();
      return plain<T>((await M.create(doc)).toObject());
    },
    async update(filter, set) {
      await connectMongo();
      const $set: Record<string, unknown> = {};
      const $unset: Record<string, 1> = {};
      for (const [k, v] of Object.entries(set)) {
        if (v === undefined) $unset[k] = 1;
        else $set[k] = v;
      }
      const r = await M.updateMany(toMongo(filter), {
        ...(Object.keys($set).length ? { $set } : {}),
        ...(Object.keys($unset).length ? { $unset } : {}),
      });
      return r.matchedCount;
    },
    async remove(filter) {
      await connectMongo();
      return (await M.deleteMany(toMongo(filter))).deletedCount;
    },
  };
}

export function createMongoDb(): DB {
  return {
    users: repo("users"),
    categories: repo("categories"),
    vendors: repo("vendors"),
    reviews: repo("reviews"),
    weddings: repo("weddings"),
    invitations: repo("invitations"),
  };
}
