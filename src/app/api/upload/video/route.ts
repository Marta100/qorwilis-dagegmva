import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { rateLimited, UPLOAD_BLOCK_MS } from "@/lib/rate-limit";
import { saveLocalVideo, UploadError, videoUploadTicket } from "@/lib/upload";

// Hosts' invitation videos. GET: how to upload (a signed Cloudinary ticket, or null = POST the file here).
export async function GET() {
  const s = await getSession();
  if (!s || s.role !== "host") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (await rateLimited("upload", s.userId))
    return NextResponse.json({ error: "tooMany" }, { status: 429, headers: { "retry-after": String(UPLOAD_BLOCK_MS / 1000) } });
  return NextResponse.json({ direct: videoUploadTicket() });
}

// POST: local storage only (dev / self-hosted); with Cloudinary the browser uploads there directly.
export async function POST(request: Request) {
  const s = await getSession();
  if (!s || s.role !== "host") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (await rateLimited("upload", s.userId))
    return NextResponse.json({ error: "tooMany" }, { status: 429, headers: { "retry-after": String(UPLOAD_BLOCK_MS / 1000) } });
  if (videoUploadTicket()) return NextResponse.json({ error: "unavailable" }, { status: 400 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "type" }, { status: 400 });
  try {
    return NextResponse.json({ url: await saveLocalVideo(file) });
  } catch (e) {
    if (e instanceof UploadError) return NextResponse.json({ error: e.code }, { status: e.code === "unavailable" ? 503 : 400 });
    throw e;
  }
}
