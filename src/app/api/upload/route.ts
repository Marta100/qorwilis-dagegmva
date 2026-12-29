import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { rateLimited, UPLOAD_BLOCK_MS } from "@/lib/rate-limit";
import { readPhoto, saveImage, UploadError } from "@/lib/upload";

// Signed-in hosts and vendors upload cover / gallery photos here.
export async function POST(request: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (await rateLimited("upload", s.userId))
    return NextResponse.json({ error: "tooMany" }, { status: 429, headers: { "retry-after": String(UPLOAD_BLOCK_MS / 1000) } });
  try {
    const { file } = await readPhoto(request);
    const url = await saveImage(file, s.role === "vendor" ? "vendors" : "events");
    return NextResponse.json({ url });
  } catch (e) {
    if (e instanceof UploadError) return NextResponse.json({ error: e.code }, { status: e.code === "unavailable" ? 503 : 400 });
    throw e;
  }
}
