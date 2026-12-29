import { promises as fs } from "node:fs";
import path from "node:path";
import seed from "../../../data/data.json";
import type { CollectionName, Collections, Filter, Repo, Sort, Store } from "./types";
import { newId } from "./util";
import { mongoStore } from "./mongo";

/*
 * Storage. With MONGODB_URI set, everything lives in MongoDB (see mongo.ts). Otherwise the JSON adapter:
 *  - "file" mode (local development): reads and writes data/data.json, shared by every browser and device.
 *  - "memory" mode (Vercel, or DATA_MODE=memory): Vercel's disk is read-only, so changes live in server
 *    memory, starting from the bundled data.json. They reset on redeploy or when the server restarts.
 * Nothing above src/lib/dataService.ts depends on which one runs.
 */

type Data = { [K in CollectionName]: Collections[K][] };
const EMPTY: Data = { users: [], categories: [], vendors: [], reviews: [], events: [], rsvps: [], photos: [] };

export function dataFilePath() {
  // The data file is read at runtime (bundled copy comes from the import above): skip build tracing.
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.DATA_FILE || "data/data.json");
}

const g = globalThis as unknown as {
  _store?: { mode: "file" | "memory"; data: Data | null; mtimeMs: number; queue: Promise<unknown> };
};
const state = (g._store ??= {
  mode: process.env.DATA_MODE === "memory" || process.env.VERCEL ? "memory" : "file",
  data: null,
  mtimeMs: 0,
  queue: Promise.resolve(),
});

export function storageMode() {
  return process.env.MONGODB_URI ? "mongo" : state.mode;
}

async function load(): Promise<Data> {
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

/** Serializes writes so concurrent requests don't overwrite each other. */
function write<R>(fn: (data: Data) => R | Promise<R>): Promise<R> {
  const run = state.queue.then(async () => {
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
      if (op === "$gte" && !(typeof v === typeof arg && (v as number) >= (arg as number))) return false;
      if (op === "$lte" && !(typeof v === typeof arg && (v as number) <= (arg as number))) return false;
      if (op === "$regex" && !(Array.isArray(v) ? v : [v]).some((x) => typeof x === "string" && new RegExp(arg as string, "i").test(x))) return false;
    }
    return true;
  }
  if (Array.isArray(v)) return v.includes(cond);
  return v === cond;
}

function matches<T>(doc: T, filter: Filter<T> = {}) {
  return Object.entries(filter).every(
    ([k, cond]) => cond === undefined || matchValue(k.split(".").reduce<unknown>((v, p) => (v as Record<string, unknown> | undefined)?.[p], doc), cond),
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
      const skip = opts?.skip ?? 0;
      return structuredClone(docs.slice(skip, opts?.limit ? skip + opts.limit : undefined));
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
  if (process.env.MONGODB_URI) return (store ??= mongoStore());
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
