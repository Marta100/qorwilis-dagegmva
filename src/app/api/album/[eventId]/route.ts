import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { addPhoto, countPhotos, getEvent, isId } from "@/lib/dataService";
import { planFeatures } from "@/lib/config";
import { ALBUM_LIMIT, rateLimited } from "@/lib/rate-limit";
import { saveImage, UploadError } from "@/lib/upload";

const MAX_PHOTOS_PER_EVENT = 1000;

// Public: guests add photos to the shared album of a PRO event (link from the QR code).
export async function POST(request: Request, ctx: RouteContext<"/api/album/[eventId]">) {
  if (await rateLimited("album"))
    return NextResponse.json({ error: "tooMany" }, { status: 429, headers: { "retry-after": String(ALBUM_LIMIT.blockMs / 1000) } });
  const { eventId } = await ctx.params;
  if (!isId(eventId)) return NextResponse.json({ error: "notFound" }, { status: 404 });
  const event = await getEvent(eventId);
  if (!event) return NextResponse.json({ error: "notFound" }, { status: 404 });
  if (!planFeatures(event.plan).pro) return NextResponse.json({ error: "pro" }, { status: 403 });
  if ((await countPhotos(eventId)) >= MAX_PHOTOS_PER_EVENT) return NextResponse.json({ error: "full" }, { status: 400 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "type" }, { status: 400 });
  const name = String(form?.get("name") ?? "").trim().slice(0, 60) || undefined;
  try {
    const url = await saveImage(file, `album-${eventId}`);
    await addPhoto(eventId, url, name);
    revalidatePath(`/invite/${eventId}/album`);
    revalidatePath(`/dashboard/${eventId}/album`);
    return NextResponse.json({ url });
  } catch (e) {
    if (e instanceof UploadError) return NextResponse.json({ error: e.code }, { status: e.code === "unavailable" ? 503 : 400 });
    throw e;
  }
}
