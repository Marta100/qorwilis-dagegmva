import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";

/*
 * Image storage.
 *  - Cloudinary when CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET are set (required on Vercel).
 *  - Otherwise, with MONGODB_URI set, photos are stored in MongoDB's "files" collection (Vercel's disk is read-only).
 *  - Otherwise files go to data/uploads/. Both are served by the /files/[name] route.
 * The browser shrinks photos before sending them; the server checks each one and stores it as WebP.
 */

import { MAX_IMAGE_BYTES, MAX_VIDEO_MB } from "./config";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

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

/** The photo in an upload request. Refuses a body that is far too large before reading it. */
export async function readPhoto(request: Request) {
  // 64 KB of room for the other form fields; saveImage checks the exact file size.
  if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES + 64 * 1024) throw new UploadError("size");
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !(file instanceof File)) throw new UploadError("type");
  return { file, form };
}

/** What the first bytes say the file is: its name and declared type can be faked. */
function isPhoto(data: Buffer) {
  const head = data.toString("latin1", 0, 12);
  return head.startsWith("\xff\xd8\xff") || head.startsWith("\x89PNG\r\n\x1a\n") || /^GIF8[79]a/.test(head) || /^RIFF[^]{4}WEBP/.test(head);
}

/** Redraws the photo as WebP, which also drops anything hidden in the file (scripts, GPS position). Animations keep moving. */
async function toWebp(data: Buffer) {
  try {
    return await sharp(data, { animated: true, failOn: "error", limitInputPixels: 100_000_000 })
      .autoOrient()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85, smartSubsample: true })
      .timeout({ seconds: 20 })
      .toBuffer();
  } catch (e) {
    console.error("[upload] not a readable photo:", (e as Error).message);
    throw new UploadError("type");
  }
}

export async function saveImage(file: File, folder: string): Promise<string> {
  if (!TYPES.includes(file.type)) throw new UploadError("type");
  if (file.size > MAX_IMAGE_BYTES) throw new UploadError("size");
  const original = Buffer.from(await file.arrayBuffer());
  if (!isPhoto(original)) throw new UploadError("type");
  const webp = await toWebp(original);

  const c = cloudinary();
  if (c) {
    const timestamp = Math.floor(Date.now() / 1000);
    const fullFolder = `gvewvie/${folder}`;
    const signature = createHash("sha1").update(`folder=${fullFolder}&timestamp=${timestamp}${c.secret}`).digest("hex");
    const form = new FormData();
    form.append("file", new File([new Uint8Array(webp)], "photo.webp", { type: "image/webp" }));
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

  const name = `${folder.replace(/[^a-z0-9-]/gi, "")}-${randomBytes(8).toString("hex")}.webp`;
  if (process.env.MONGODB_URI) {
    // shortcut: photos live in MongoDB (usually ~300 KB each); switch to Cloudinary when storage grows.
    try {
      const { mongoFiles } = await import("./data/mongo");
      await (await mongoFiles()).insertOne({ _id: name, type: "image/webp", size: webp.length, data: webp, createdAt: new Date().toISOString() });
    } catch (e) {
      console.error("[upload] MongoDB:", (e as Error).message);
      throw new UploadError("unavailable");
    }
    return `/files/${name}`;
  }
  try {
    await fs.mkdir(uploadDir(), { recursive: true });
    await fs.writeFile(path.join(uploadDir(), name), webp);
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
