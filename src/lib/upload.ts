import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

/*
 * Image storage.
 *  - Cloudinary when CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET are set (required on Vercel).
 *  - Otherwise, with MONGODB_URI set, photos are stored in MongoDB's "files" collection (Vercel's disk is read-only).
 *  - Otherwise files go to data/uploads/. Both are served by the /files/[name] route.
 * The browser shrinks photos before sending them, so uploads stay small.
 */

import { MAX_VIDEO_MB } from "./config";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

export class UploadError extends Error {
  constructor(public code: "type" | "size" | "unavailable") {
    super(code);
  }
}

export function uploadDir() {
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), "data/uploads");
}

function cloudinary() {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  return cloud && key && secret ? { cloud, key, secret } : null;
}

export async function saveImage(file: File, folder: string): Promise<string> {
  const ext = TYPES[file.type];
  if (!ext) throw new UploadError("type");
  if (file.size > MAX_IMAGE_BYTES) throw new UploadError("size");

  const c = cloudinary();
  if (c) {
    const timestamp = Math.floor(Date.now() / 1000);
    const fullFolder = `gvewvie/${folder}`;
    const signature = createHash("sha1").update(`folder=${fullFolder}&timestamp=${timestamp}${c.secret}`).digest("hex");
    const form = new FormData();
    form.append("file", file);
    form.append("api_key", c.key);
    form.append("timestamp", String(timestamp));
    form.append("folder", fullFolder);
    form.append("signature", signature);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/upload`, { method: "POST", body: form }).catch((e: Error) => {
      console.error("[upload] Cloudinary:", e.message);
      throw new UploadError("unavailable");
    });
    const data = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
    if (!res.ok || !data.secure_url) {
      console.error(`[upload] Cloudinary ${res.status}: ${data.error?.message ?? "no secure_url"}`);
      throw new UploadError("unavailable");
    }
    return data.secure_url;
  }

  const name = `${folder.replace(/[^a-z0-9-]/gi, "")}-${randomBytes(8).toString("hex")}.${ext}`;
  if (process.env.MONGODB_URI) {
    // shortcut: photos live in MongoDB (≤4 MB each, usually ~300 KB after the browser shrinks them); switch to Cloudinary when storage grows.
    try {
      const { mongoFiles } = await import("./data/mongo");
      await (await mongoFiles()).insertOne({ _id: name, type: file.type, size: file.size, data: Buffer.from(await file.arrayBuffer()), createdAt: new Date().toISOString() });
    } catch (e) {
      console.error("[upload] MongoDB:", (e as Error).message);
      throw new UploadError("unavailable");
    }
    return `/files/${name}`;
  }
  try {
    await fs.mkdir(uploadDir(), { recursive: true });
    await fs.writeFile(path.join(uploadDir(), name), Buffer.from(await file.arrayBuffer()));
  } catch (e) {
    // Read-only disk (Vercel without Cloudinary or MongoDB).
    console.error("[upload] disk:", (e as Error).message);
    throw new UploadError("unavailable");
  }
  return `/files/${name}`;
}

const VIDEO_EXT: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };

/**
 * Signed fields for a browser-to-Cloudinary video upload: Vercel functions cap request bodies at 4.5 MB,
 * so videos never pass through this server there. null = no Cloudinary (local disk via saveLocalVideo).
 */
export function videoUploadTicket() {
  const c = cloudinary();
  if (!c) return null;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "gvewvie/videos";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${c.secret}`).digest("hex");
  return { url: `https://api.cloudinary.com/v1_1/${c.cloud}/video/upload`, fields: { api_key: c.key, timestamp: String(timestamp), folder, signature } };
}

/** Only our own uploads are accepted as a video URL (a Cloudinary URL must be on this account's cloud). */
export function isOwnVideoUrl(url: string) {
  if (/^\/files\/[a-z0-9-]+\.(mp4|webm|mov)$/i.test(url)) return true;
  const c = cloudinary();
  return !!c && url.startsWith(`https://res.cloudinary.com/${c.cloud}/video/upload/`);
}

export async function saveLocalVideo(file: File): Promise<string> {
  const ext = VIDEO_EXT[file.type];
  if (!ext) throw new UploadError("type");
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw new UploadError("size");
  const name = `video-${randomBytes(8).toString("hex")}.${ext}`;
  try {
    await fs.mkdir(uploadDir(), { recursive: true });
    await fs.writeFile(path.join(uploadDir(), name), Buffer.from(await file.arrayBuffer()));
  } catch {
    throw new UploadError("unavailable");
  }
  return `/files/${name}`;
}

/**
 * The stored name of a photo this site uploaded (a file name, or a Cloudinary public id in our own folder), else null.
 * Strict on purpose: these names get deleted, so an unusual address is left alone.
 */
export function imageId(url: string) {
  const local = /^\/files\/([a-z0-9-]+\.(?:jpg|png|webp|gif))$/i.exec(url);
  if (local) return local[1];
  const remote = /^https:\/\/res\.cloudinary\.com\/([\w-]+)\/image\/upload\/(?:v\d+\/)?(gvewvie\/[\w/-]+)\.\w+$/.exec(url);
  return remote && remote[1] === process.env.CLOUDINARY_CLOUD_NAME ? remote[2] : null;
}

/** Deletes uploaded photos wherever they are stored. Never throws: a failure is logged and the file stays. */
export async function deleteImages(urls: string[]) {
  const ids = urls.map(imageId).filter((id) => id !== null);
  const remote = ids.filter((id) => id.startsWith("gvewvie/"));
  const local = ids.filter((id) => !id.startsWith("gvewvie/"));
  if (urls.some((u) => u.startsWith("https://res.cloudinary.com/")) && !cloudinary())
    console.error("[upload] Cloudinary photos were not deleted: the CLOUDINARY_* keys are missing");
  const jobs: Promise<unknown>[] = local.map((name) => fs.rm(path.join(uploadDir(), name), { force: true }));
  if (local.length && process.env.MONGODB_URI)
    jobs.push(import("./data/mongo").then(async ({ mongoFiles }) => (await mongoFiles()).deleteMany({ _id: { $in: local } })));
  // The Admin API takes 100 names per call.
  for (let i = 0; i < remote.length; i += 100) jobs.push(deleteFromCloudinary(remote.slice(i, i + 100)));
  for (const r of await Promise.allSettled(jobs)) if (r.status === "rejected") console.error("[upload] delete:", (r.reason as Error).message);
}

async function deleteFromCloudinary(ids: string[]) {
  const c = cloudinary();
  if (!c) return;
  const body = new URLSearchParams(ids.map((id) => ["public_ids[]", id]));
  body.set("invalidate", "true"); // also clear the copies on Cloudinary's CDN
  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/resources/image/upload`, {
    method: "DELETE",
    headers: { authorization: `Basic ${Buffer.from(`${c.key}:${c.secret}`).toString("base64")}` },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Cloudinary ${res.status} for ${ids.length} photo(s), first: ${ids[0]}`);
}
