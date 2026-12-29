import { headers } from "next/headers";

const MAX_REQUESTS = 5;
const WINDOW_MS = 60_000;
const BLOCK_MS = 15 * 60_000;

/** Album photos: generous, because all guests on one venue Wi-Fi share an address and each sends up to 10 photos at a time. */
export const UPLOAD_BLOCK_MS = 60_000;
export const ALBUM_LIMIT = { max: 100, blockMs: UPLOAD_BLOCK_MS };
/** Uploads by a signed-in account: two full picks of 10 photos a minute. */
export const UPLOAD_LIMIT = { max: 20, blockMs: UPLOAD_BLOCK_MS };

type Entry = { hits: number[]; blockedUntil: number };
// On globalThis so every route bundle and dev reload shares the same counts.
const g = globalThis as unknown as { _rateLimit?: Map<string, Entry> };
const entries = (g._rateLimit ??= new Map<string, Entry>());

/** Counts one request. True when `key` is blocked: by default the 6th request within a minute starts a 15-minute block. */
export function hitLimit(key: string, now = Date.now(), { max, blockMs } = { max: MAX_REQUESTS, blockMs: BLOCK_MS }) {
  if (entries.size > 1000) {
    for (const [k, e] of entries) if (e.blockedUntil <= now && now - e.hits[e.hits.length - 1] >= WINDOW_MS) entries.delete(k);
  }
  const entry = entries.get(key) ?? { hits: [], blockedUntil: 0 };
  if (entry.blockedUntil > now) return true;
  entry.hits = [...entry.hits.filter((at) => now - at < WINDOW_MS), now];
  const blocked = entry.hits.length > max;
  if (blocked) {
    entry.hits = [now];
    entry.blockedUntil = now + blockMs;
  }
  entries.set(key, entry);
  return blocked;
}

/** Limits the current visitor, by account when given, else by IP address. Each scope has its own count. */
// shortcut: counts are per server instance and reset on restart, move to a shared store when traffic spans several instances.
export async function rateLimited(scope: "login" | "register" | "google" | "album" | "upload", userId?: string) {
  const limit = { album: ALBUM_LIMIT, upload: UPLOAD_LIMIT }[scope as string];
  if (userId) return hitLimit(`${scope}:${userId}`, Date.now(), limit);
  // Vercel overwrites x-forwarded-for, so a visitor can't fake it there.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return hitLimit(`${scope}:${ip}`, Date.now(), limit);
}
