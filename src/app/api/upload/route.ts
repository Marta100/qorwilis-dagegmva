import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { saveImage, UploadError } from "@/lib/upload";

// Signed-in hosts and vendors upload cover / gallery photos here.
export async function POST(request: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "type" }, { status: 400 });
  try {
    const url = await saveImage(file, s.role === "vendor" ? "vendors" : "events");
    return NextResponse.json({ url });
  } catch (e) {
    if (e instanceof UploadError) return NextResponse.json({ error: e.code }, { status: e.code === "unavailable" ? 503 : 400 });
    throw e;
  }
}
