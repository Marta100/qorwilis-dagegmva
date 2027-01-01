import { promises as fs } from "node:fs";
import path from "node:path";
import { uploadDir } from "@/lib/upload";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
};

// Serves photos stored locally in data/uploads/, then photos stored in MongoDB.
export async function GET(_: Request, ctx: RouteContext<"/files/[name]">) {
  const { name } = await ctx.params;
  const m = /^[a-z0-9-]+\.(jpg|png|webp|gif)$/i.exec(name);
  if (!m) return new Response("Not found", { status: 404 });
  const headers = { "content-type": TYPES[m[1].toLowerCase()], "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" };
  const file = path.join(uploadDir(), name);
  try {
    const data = await fs.readFile(file);
    return new Response(data, { headers: { ...headers, "content-length": String(data.length) } });
  } catch {
    if (!process.env.MONGODB_URI) return new Response("Not found", { status: 404 });
  }
  const { mongoFiles } = await import("@/lib/data/mongo");
  const doc = await (await mongoFiles()).findOne({ _id: name });
  if (!doc) return new Response("Not found", { status: 404 });
  // The driver returns BSON Binary; .buffer holds the bytes.
  const data = Uint8Array.from((doc.data as unknown as { buffer: Uint8Array }).buffer);
  return new Response(data, { headers: { ...headers, "content-type": doc.type, "content-length": String(data.length) } });
}
