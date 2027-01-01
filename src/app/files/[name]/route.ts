import { imageId, readStored } from "@/lib/upload";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
};

// Serves the photos kept in data/uploads/ or in MongoDB.
export async function GET(_: Request, ctx: RouteContext<"/files/[name]">) {
  const { name } = await ctx.params;
  const data = imageId(`/files/${name}`) && (await readStored(name));
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(data, { headers: { "content-type": TYPES[name.split(".")[1].toLowerCase()], "content-length": String(data.length), "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
