import { promises as fs } from "node:fs";
import path from "node:path";
import { uploadDir } from "@/lib/upload";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
  mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime",
};

// Serves photos and videos stored locally in data/uploads/, then photos stored in MongoDB. Videos need byte ranges for seeking (Safari requires them).
export async function GET(request: Request, ctx: RouteContext<"/files/[name]">) {
  const { name } = await ctx.params;
  const m = /^[a-z0-9-]+\.(jpg|png|webp|gif|mp4|webm|mov)$/i.exec(name);
  if (!m) return new Response("Not found", { status: 404 });
  const headers = { "content-type": TYPES[m[1].toLowerCase()], "cache-control": "public, max-age=31536000, immutable", "accept-ranges": "bytes", "x-content-type-options": "nosniff" };
  const file = path.join(uploadDir(), name);
  try {
    const { size } = await fs.stat(file);
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
    if (!range) return new Response(await fs.readFile(file), { headers: { ...headers, "content-length": String(size) } });
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    const fh = await fs.open(file);
    try {
      const buf = Buffer.alloc(end - start + 1);
      await fh.read(buf, 0, buf.length, start);
      return new Response(buf, { status: 206, headers: { ...headers, "content-length": String(buf.length), "content-range": `bytes ${start}-${end}/${size}` } });
    } finally {
      await fh.close();
    }
  } catch {
    if (!process.env.MONGODB_URI || TYPES[m[1].toLowerCase()].startsWith("video/")) return new Response("Not found", { status: 404 });
  }
  const { mongoFiles } = await import("@/lib/data/mongo");
  const doc = await (await mongoFiles()).findOne({ _id: name });
  if (!doc) return new Response("Not found", { status: 404 });
  // The driver returns BSON Binary; .buffer holds the bytes.
  const data = Uint8Array.from((doc.data as unknown as { buffer: Uint8Array }).buffer);
  return new Response(data, { headers: { ...headers, "content-type": doc.type, "content-length": String(data.length) } });
}
