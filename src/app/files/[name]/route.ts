import { promises as fs } from "node:fs";
import path from "node:path";
import { uploadDir } from "@/lib/upload";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

// Serves photos stored locally in data/uploads/.
export async function GET(_: Request, ctx: RouteContext<"/files/[name]">) {
  const { name } = await ctx.params;
  const m = /^[a-z0-9-]+\.(jpg|png|webp|gif)$/i.exec(name);
  if (!m) return new Response("Not found", { status: 404 });
  try {
    const body = await fs.readFile(path.join(uploadDir(), name));
    return new Response(body, {
      headers: { "content-type": TYPES[m[1].toLowerCase()], "cache-control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
