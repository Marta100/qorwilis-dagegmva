import { expirePhotos } from "@/lib/dataService";
import { deleteImages } from "@/lib/upload";

// Called once a day by Vercel (vercel.json), which sends CRON_SECRET. Without the secret nobody can run it.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const urls = await expirePhotos();
  await deleteImages(urls);
  if (urls.length) console.log(`[photos] deleted ${urls.length} photos of past events`);
  return Response.json({ deleted: urls.length });
}
