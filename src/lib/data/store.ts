import { promises as fs } from "node:fs";
import path from "node:path";
import seed from "../../../data/data.json";
import type { CollectionName, Collections, Filter, Repo, Sort, Store } from "./types";
import { newId } from "./util";

/*
 * JSON storage adapter.
 *  - "file" mode (local development): reads and writes data/data.json, shared by every browser and device.
 *  - "redis" mode (Vercel with Upstash Redis): the same document lives in Redis, shared by every server instance
 *    and kept across deploys. Seeded once from the bundled data.json; writes are compare-and-set on a version key.
 *  - "memory" mode (DATA_MODE=memory, or Vercel without Redis): changes live in one server's memory, starting from
 *    the bundled data.json. Other instances don't see them and they reset on redeploy, so a new event can 404.
 * MongoDB will replace this file later; nothing above src/lib/dataService.ts needs to change.
 */

type Data = { [K in CollectionName]: Collections[K][] };
const EMPTY: Data = { users: [], categories: [], vendors: [], reviews: [], events: [], rsvps: [], photos: [] };

export function dataFilePath() {
  // The data file is read at runtime (bundled copy comes from the import above): skip build tracing.
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.DATA_FILE || "data/data.json");
}

// Vercel's Upstash integration names these KV_REST_API_*; Upstash's own docs use UPSTASH_REDIS_REST_*.
const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = process.env.DATA_KEY || "gvewvie:data";
const VER = `${KEY}:ver`;

type Mode = "file" | "memory" | "redis";
function pickMode(): Mode {
  const m = process.env.DATA_MODE;
  if (m === "file" || m === "memory" || m === "redis") return m;
  if (REDIS_URL && REDIS_TOKEN) return "redis";
  return process.env.VERCEL ? "memory" : "file";
}

const g = globalThis as unknown as {
  _store?: { mode: Mode; data: Data | null; mtimeMs: number; ver: string; queue: Promise<unknown> };
};
const state = (g._store ??= { mode: pickMode(), data: null, mtimeMs: 0, ver: "", queue: Promise.resolve() });

async function redis(cmd: (string | number)[]): Promise<unknown> {
  if (!REDIS_URL || !REDIS_TOKEN) throw new Error("Redis storage selected but KV_REST_API_URL / KV_REST_API_TOKEN are not set");
  const res = await fetch(REDIS_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${REDIS_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as { result?: unknown; error?: string };
  if (!res.ok || body.error) throw new Error(`Redis: ${body.error ?? res.status}`);
  return body.result;
}

// One round trip: the version, plus the document only when it changed since our cached copy.
const READ = `local v = redis.call('GET', KEYS[2]) or '0'
if v == ARGV[1] then return {v} end
return {v, redis.call('GET', KEYS[1])}`;
// Write only if nobody else wrote since we read; returns the new version, or 0 on a conflict.
const CAS = `if (redis.call('GET', KEYS[2]) or '0') ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2])
return redis.call('INCR', KEYS[2])`;
const SEED = `if redis.call('EXISTS', KEYS[1]) == 0 then redis.call('SET', KEYS[1], ARGV[1]); redis.call('SET', KEYS[2], '1') end
return 1`;

async function loadRedis(): Promise<Data> {
  const [ver, raw] = (await redis(["EVAL", READ, 2, KEY, VER, state.data ? state.ver : ""])) as [string, string | null | undefined];
  if (raw === undefined && state.data) return state.data;
  if (raw == null) {
    // First run on this database: start from the bundled data.json.
    await redis(["EVAL", SEED, 2, KEY, VER, JSON.stringify({ ...EMPTY, ...(seed as unknown as Partial<Data>) })]);
    state.data = null;
    return loadRedis();
  }
  state.data = { ...EMPTY, ...(JSON.parse(raw) as Partial<Data>) };
  state.ver = String(ver);
  return state.data;
}

export function storageMode() {
  return state.mode;
}

async function load(): Promise<Data> {
  if (state.mode === "redis") return loadRedis();
  if (state.mode === "memory") {
    state.data ??= { ...EMPTY, ...structuredClone(seed as unknown as Partial<Data>) };
    return state.data;
  }
  const file = dataFilePath();
  try {
    const { mtimeMs } = await fs.stat(file);
    if (state.data && state.mtimeMs === mtimeMs) return state.data;
    state.data = { ...EMPTY, ...(JSON.parse(await fs.readFile(file, "utf8")) as Partial<Data>) };
    state.mtimeMs = mtimeMs;
    return state.data;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(EMPTY);
    throw e;
  }
}

async function save(data: Data) {
  if (state.mode === "memory") {
    state.data = data;
    return;
  }
  const file = dataFilePath();
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmp, file);
    state.data = data;
    state.mtimeMs = (await fs.stat(file)).mtimeMs;
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code !== "EROFS" && code !== "EACCES" && code !== "EPERM") throw e;
    // Read-only disk: fall back to memory so the app keeps working.
    state.mode = "memory";
    state.data = data;
  }
}

/** Redis: apply the change to the latest copy; if another instance wrote in between, re-read and apply again. */
async function writeRedis<R>(fn: (data: Data) => R | Promise<R>): Promise<R> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const data = structuredClone(await loadRedis());
    const result = await fn(data);
    const ver = Number(await redis(["EVAL", CAS, 2, KEY, VER, state.ver, JSON.stringify(data)]));
    if (ver) {
      state.data = data;
      state.ver = String(ver);
      return result;
    }
    state.data = null;
  }
  throw new Error("Redis: too many concurrent writes, try again");
}

/** Serializes writes so concurrent requests don't overwrite each other. */
function write<R>(fn: (data: Data) => R | Promise<R>): Promise<R> {
  const run = state.queue.then(async () => {
    if (state.mode === "redis") return writeRedis(fn);
    const data = structuredClone(await load());
    const result = await fn(data);
    await save(data);
    return result;
  });
  state.queue = run.catch(() => undefined);
  return run;
}

function isOps(c: unknown): c is Record<string, unknown> {
  return !!c && typeof c === "object" && !Array.isArray(c) && Object.keys(c).some((k) => k.startsWith("$"));
}

function matchValue(v: unknown, cond: unknown): boolean {
  if (isOps(cond)) {
    for (const [op, arg] of Object.entries(cond)) {
      if (op === "$in" && !(arg as unknown[]).some((a) => matchValue(v, a))) return false;
      if (op === "$ne" && matchValue(v, arg)) return false;
      if (op === "$gte" && !(typeof v === "number" && v >= (arg as number))) return false;
      if (op === "$lte" && !(typeof v === "number" && v <= (arg as number))) return false;
      if (op === "$regex" && !(typeof v === "string" && new RegExp(arg as string, "i").test(v))) return false;
    }
    return true;
  }
  if (Array.isArray(v)) return v.includes(cond);
  return v === cond;
}

function matches<T>(doc: T, filter: Filter<T> = {}) {
  return Object.entries(filter).every(
    ([k, cond]) => cond === undefined || matchValue((doc as unknown as Record<string, unknown>)[k], cond),
  );
}

function compare(a: unknown, b: unknown) {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;
  return (a as number) < (b as number) ? -1 : 1;
}

function sorted<T>(docs: T[], sort?: Sort<T>) {
  if (!sort) return docs;
  const keys = Object.entries(sort) as [keyof T, 1 | -1][];
  return [...docs].sort((x, y) => {
    for (const [k, dir] of keys) {
      const c = compare(x[k], y[k]);
      if (c) return c * dir;
    }
    return 0;
  });
}

function repo<K extends CollectionName>(name: K): Repo<Collections[K]> {
  type T = Collections[K];
  const all = async () => (await load())[name] as T[];
  return {
    async find(filter, opts) {
      const docs = sorted((await all()).filter((d) => matches(d, filter)), opts?.sort);
      return structuredClone(opts?.limit ? docs.slice(0, opts.limit) : docs);
    },
    async findOne(filter) {
      const d = (await all()).find((x) => matches(x, filter));
      return d ? structuredClone(d) : null;
    },
    async findById(id) {
      const d = (await all()).find((x) => x._id === id);
      return d ? structuredClone(d) : null;
    },
    async count(filter) {
      return (await all()).filter((d) => matches(d, filter)).length;
    },
    insert(doc) {
      return write((data) => {
        const full = { ...doc, _id: doc._id ?? newId(), createdAt: doc.createdAt ?? new Date().toISOString() } as T;
        (data[name] as T[]).push(full);
        return structuredClone(full);
      });
    },
    update(filter, set) {
      return write((data) => {
        let n = 0;
        for (const d of data[name] as T[]) {
          if (!matches(d, filter)) continue;
          n++;
          for (const [k, v] of Object.entries(set)) {
            const rec = d as unknown as Record<string, unknown>;
            if (v === undefined) delete rec[k];
            else rec[k] = structuredClone(v);
          }
        }
        return n;
      });
    },
    remove(filter) {
      return write((data) => {
        const before = data[name].length;
        (data as unknown as Record<string, T[]>)[name] = (data[name] as T[]).filter((d) => !matches(d, filter));
        return before - data[name].length;
      });
    },
  };
}

let store: Store | null = null;

export function getStore(): Store {
  store ??= {
    users: repo("users"),
    categories: repo("categories"),
    vendors: repo("vendors"),
    reviews: repo("reviews"),
    events: repo("events"),
    rsvps: repo("rsvps"),
    photos: repo("photos"),
  };
  return store;
}
