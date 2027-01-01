import { Readable } from "node:stream";
import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getOwnedEvent, isId, listPhotos } from "@/lib/dataService";
import { getI18n } from "@/lib/i18n/server";
import { imageId, readImage } from "@/lib/upload";
import { zip } from "@/lib/zip";

const AT_ONCE = 8;

// Every uploaded photo of the host's event (album and cover) as one ZIP.
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "host") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const eventId = request.nextUrl.searchParams.get("event") ?? "";
  const event = isId(eventId) ? await getOwnedEvent(session.userId, eventId) : null;
  if (!event) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const [{ t }, photos] = await Promise.all([getI18n(), listPhotos(eventId, 0)]);

  const wanted = photos.reverse().map((p, i) => ({
    url: p.url,
    at: p.createdAt,
    // Guests type their names: keep letters and digits of any language only.
    name: [String(i + 1).padStart(4, "0"), p.uploaderName?.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "")].filter(Boolean).join("-"),
  }));
  if (event.coverUrl && imageId(event.coverUrl)) wanted.unshift({ url: event.coverUrl, at: event.createdAt, name: "cover" });
  if (!wanted.length) return NextResponse.json({ error: "not_found" }, { status: 404 });

  async function* files() {
    const missing: string[] = [];
    for (let i = 0; i < wanted.length; i += AT_ONCE) {
      const batch = wanted.slice(i, i + AT_ONCE);
      const data = await Promise.all(batch.map((p) => readImage(p.url)));
      for (const [j, { url, at, name }] of batch.entries()) {
        const photo = data[j];
        if (photo) yield { name: `${name}.${/\.(\w+)$/.exec(url)![1]}`, data: photo, at };
        else missing.push(`${name}: ${url}`);
      }
    }
    // The host may rely on this copy once the originals are deleted, so a gap must be visible.
    if (missing.length) yield { name: "MISSING.txt", data: Buffer.from([t.album.zipMissing, ...missing].join("\r\n")), at: new Date().toISOString() };
  }

  return new Response(Readable.toWeb(Readable.from(zip(files()))) as ReadableStream<Uint8Array>, {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="photos-${eventId.slice(-6)}.zip"`,
      "cache-control": "no-store",
    },
  });
}
