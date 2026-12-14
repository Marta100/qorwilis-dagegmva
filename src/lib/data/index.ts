import type { DB } from "./types";

export * from "./types";
export { newId, isId, escapeRegex } from "./util";

/**
 * Storage driver:
 *  - "json"  → local file data/data.json (default when MONGODB_URI is empty). For development and demos.
 *  - "mongo" → MongoDB via Mongoose (default when MONGODB_URI is set). Use this on Vercel.
 */
export function driverName(): "json" | "mongo" {
  const d = process.env.DATA_DRIVER;
  if (d === "json" || d === "mongo") return d;
  return process.env.MONGODB_URI ? "mongo" : "json";
}

const g = globalThis as unknown as { _db?: DB };

export async function getDb(): Promise<DB> {
  if (g._db) return g._db;
  g._db =
    driverName() === "mongo"
      ? (await import("./mongo-driver")).createMongoDb()
      : (await import("./json-driver")).createJsonDb();
  return g._db;
}
