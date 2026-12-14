import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { PLANS } from "@/lib/config";
import { getDb } from "@/lib/data";

// Returns a short-lived Cloudinary signature so the browser can upload directly
// (Vercel functions have a ~4.5 MB body limit, so files must not pass through us).
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (!cloud || !key || !secret) return NextResponse.json({ notConfigured: true }, { status: 501 });

  const body = (await req.json().catch(() => ({}))) as { kind?: string };
  const kind = body.kind === "video" ? "video" : "image";

  if (kind === "video") {
    if (session.role !== "couple") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const w = await (await getDb()).weddings.findOne({ owner: session.userId });
    if (!w || !PLANS[w.plan].video) return NextResponse.json({ error: "premium_required" }, { status: 403 });
  }

  const folder = `kulaba/${session.role}/${session.userId}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = createHash("sha1").update(toSign + secret).digest("hex");

  return NextResponse.json({
    url: `https://api.cloudinary.com/v1_1/${cloud}/${kind}/upload`,
    apiKey: key,
    timestamp,
    folder,
    signature,
  });
}
