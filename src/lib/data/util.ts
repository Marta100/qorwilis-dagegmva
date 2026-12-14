import { randomBytes } from "node:crypto";

/** 24-char hex id, compatible with MongoDB ObjectId. */
export function newId() {
  const ts = Math.floor(Date.now() / 1000).toString(16).padStart(8, "0");
  return ts + randomBytes(8).toString("hex");
}

export function isId(v: unknown): v is string {
  return typeof v === "string" && /^[a-f0-9]{24}$/i.test(v);
}

export function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
