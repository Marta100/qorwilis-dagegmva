import { promises as fs } from "node:fs";
import path from "node:path";
import type { CollectionName, Collections, DB, Filter, Repo, Sort } from "./types";
import { newId } from "./util";

// Local-file storage for development and demos. All collections live in one JSON file.
// Not for production on Vercel: its filesystem is read-only / not shared between instances.

type Store = { [K in CollectionName]: Collections[K][] };
const EMPTY: Store = { users: [], categories: [], vendors: [], reviews: [], weddings: [], invitations: [] };

export function dataFilePath() {
  return path.resolve(process.cwd(), process.env.DATA_FILE || "data/data.json");
}

let cache: { mtimeMs: number; store: Store } | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<Store> {
  const file = dataFilePath();
  try {
    const { mtimeMs } = await fs.stat(file);
    if (cache && cache.mtimeMs === mtimeMs) return cache.store;
    const store = { ...EMPTY, ...(JSON.parse(await fs.readFile(file, "utf8")) as Partial<Store>) };
    cache = { mtimeMs, store };
    return store;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(EMPTY);
    throw e;
  }
}

async function save(store: Store) {
  const file = dataFilePath();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tmp, file);
  cache = { mtimeMs: (await fs.stat(file)).mtimeMs, store };
}

/** Serializes writes so concurrent requests don't overwrite each other. */
function write<R>(fn: (store: Store) => R | Promise<R>): Promise<R> {
  const run = queue.then(async () => {
    const store = structuredClone(await load());
    const result = await fn(store);
    await save(store);
    return result;
  });
  queue = run.catch(() => undefined);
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
  return Object.entries(filter).every(([k, cond]) => cond === undefined || matchValue((doc as Record<string, unknown>)[k], cond));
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
      return write((s) => {
        const full = { ...doc, _id: doc._id ?? newId(), createdAt: doc.createdAt ?? new Date().toISOString() } as T;
        (s[name] as T[]).push(full);
        return structuredClone(full);
      });
    },
    update(filter, set) {
      return write((s) => {
        let n = 0;
        for (const d of s[name] as T[]) {
          if (!matches(d, filter)) continue;
          n++;
          for (const [k, v] of Object.entries(set)) {
            if (v === undefined) delete (d as unknown as Record<string, unknown>)[k];
            else (d as unknown as Record<string, unknown>)[k] = structuredClone(v);
          }
        }
        return n;
      });
    },
    remove(filter) {
      return write((s) => {
        const before = s[name].length;
        (s as unknown as Record<string, T[]>)[name] = (s[name] as T[]).filter((d) => !matches(d, filter));
        return before - s[name].length;
      });
    },
  };
}

export function createJsonDb(): DB {
  return {
    users: repo("users"),
    categories: repo("categories"),
    vendors: repo("vendors"),
    reviews: repo("reviews"),
    weddings: repo("weddings"),
    invitations: repo("invitations"),
  };
}
