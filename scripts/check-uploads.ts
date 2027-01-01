// Run: npx tsx --conditions=react-server scripts/check-uploads.ts — photo checks, WebP conversion and deletion, with stand-ins for Cloudinary and MongoDB (no network).
import assert from "node:assert";
import { createHash } from "node:crypto";
import sharp from "sharp";

const calls: { url: string; init: RequestInit }[] = [];
let status = 200;
globalThis.fetch = (async (url: string, init: RequestInit) => {
  calls.push({ url, init });
  return new Response(url.endsWith("/image/upload") && init.method === "POST" ? '{"secure_url":"https://cdn/x.jpg"}' : "{}", { status });
}) as typeof fetch;
const removed: unknown[] = [];
(globalThis as unknown as { _mongo: unknown })._mongo = Promise.resolve({ collection: (name: string) => ({ deleteMany: async (q: unknown) => removed.push([name, q]) }) });
const logged: string[] = [];
console.error = (...a: unknown[]) => void logged.push(a.join(" "));

async function main() {
  Object.assign(process.env, { MONGODB_URI: "stand-in", CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "k", CLOUDINARY_API_SECRET: "s" });
  const { deleteImages, imageId, saveImage } = await import("../src/lib/upload");
  const cdn = "https://res.cloudinary.com/demo/image/upload/";

  assert.equal(imageId("/files/album-ab12.jpg"), "album-ab12.jpg");
  assert.equal(imageId(`${cdn}v17/gvewvie/events/Ab_c.jpg`), "gvewvie/events/Ab_c");
  // Never ours to delete: another account, another folder, a rewritten address, a path trick, a sample photo.
  for (const url of ["https://res.cloudinary.com/other/image/upload/v1/gvewvie/events/a.jpg", `${cdn}v1/private/a.jpg`, `${cdn}w_10/v1/gvewvie/events/a.jpg`, `${cdn}v1/gvewvie/events/a.jpg?x`, "/files/../a.jpg", "/mock/a.jpg", "https://example.com/files/a.jpg"])
    assert.equal(imageId(url), null, url);

  // Upload: goes to Cloudinary, signed over exactly the fields sent.
  const photo = (data: BlobPart, type = "image/jpeg") => new File([data], "a.jpg", { type });
  const jpeg = new Uint8Array(await sharp({ create: { width: 3000, height: 1500, channels: 3, background: "red" } }).withMetadata({ orientation: 6 }).jpeg().toBuffer());
  assert.equal(await saveImage(photo(jpeg), "profiles"), "https://cdn/x.jpg");
  const sent = calls.pop()!;
  const form = sent.init.body as FormData;
  assert.equal(sent.url, "https://api.cloudinary.com/v1_1/demo/image/upload");
  assert.equal(form.get("folder"), "gvewvie/profiles");
  // Stored as upright WebP, at most 1920 px, without the camera's hidden data.
  const stored = await sharp(await (form.get("file") as File).arrayBuffer()).metadata();
  assert.deepEqual([stored.format, stored.width, stored.height, stored.exif], ["webp", 960, 1920, undefined]);
  assert.equal(form.get("signature"), createHash("sha1").update(`folder=gvewvie/profiles&timestamp=${form.get("timestamp")}s`).digest("hex"));

  // An animated GIF keeps its frames.
  const frames = await Promise.all(["red", "blue"].map((background) => sharp({ create: { width: 20, height: 20, channels: 3, background } }).png().toBuffer()));
  await saveImage(photo(new Uint8Array(await sharp(frames, { join: { animated: true } }).gif().toBuffer()), "image/gif"), "events");
  assert.equal((await sharp(await ((calls.pop()!.init.body as FormData).get("file") as File).arrayBuffer()).metadata()).pages, 2);

  // Refused before anything is stored: scripts and pages named as photos, SVG, a broken photo, a wrong type, over 2 MB.
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>alert(1)</script></svg>';
  for (const file of [photo("<script>alert(1)</script>"), photo(svg), photo(svg, "image/svg+xml"), photo(jpeg.slice(0, 40)), photo(jpeg, "text/html"), photo("")])
    await assert.rejects(saveImage(file, "events"), { code: "type" });
  await assert.rejects(saveImage(photo(new Uint8Array(2 * 1024 * 1024 + 1)), "events"), { code: "size" });
  assert.equal(calls.length, 0);
  logged.length = 0;

  await deleteImages(["/files/album-ab12.jpg", ...Array.from({ length: 101 }, (_, i) => `${cdn}v1/gvewvie/album-x/p${i}.jpg`)]);
  assert.deepEqual(removed, [["files", { _id: { $in: ["album-ab12.jpg"] } }]]);
  assert.deepEqual(calls.map((c) => (c.init.body as URLSearchParams).getAll("public_ids[]").length), [100, 1]);
  assert.equal(calls[0].url, "https://api.cloudinary.com/v1_1/demo/resources/image/upload");
  assert.equal(calls[0].init.method, "DELETE");
  assert.deepEqual(logged, []);

  status = 401; // wrong keys: logged, not thrown
  await deleteImages([`${cdn}v1/gvewvie/events/a.jpg`]);
  assert.match(logged.join(), /Cloudinary 401/);

  // Reading photos back for the ZIP: only our own addresses are fetched, and one failure is tried again.
  const { readImage } = await import("../src/lib/upload");
  const at = (n: number) => calls.length - n;
  let n = calls.length;
  for (const url of ["http://169.254.169.254/x.jpg", "https://res.cloudinary.com/other/image/upload/v1/gvewvie/events/a.jpg"]) assert.equal(await readImage(url), null);
  assert.equal(at(n), 0);
  for (const [code, tries, found] of [[200, 1, true], [404, 1, false], [500, 2, false]] as const) {
    status = code;
    n = calls.length;
    assert.deepEqual([!!(await readImage(`${cdn}v1/gvewvie/events/a.jpg`)), at(n)], [found, tries], String(code));
  }

  // The ZIP opens in another program's reader, with checksums, names in Georgian and an empty file.
  const { zip } = await import("../src/lib/zip");
  const { default: JSZip } = await import("jszip"); // comes with exceljs
  const parts: Uint8Array[] = [];
  const files = [{ name: "ფოტო.webp", data: new Uint8Array(70_000).fill(7) }, { name: "b.webp", data: new Uint8Array() }];
  for await (const part of zip((async function* () { for (const f of files) yield { ...f, at: "2027-01-01T20:30:10.000Z" }; })())) parts.push(part);
  const opened = await JSZip.loadAsync(Buffer.concat(parts), { checkCRC32: true });
  assert.deepEqual(Object.keys(opened.files), files.map((f) => f.name));
  for (const f of files) assert.deepEqual(await opened.files[f.name].async("uint8array"), f.data);
  assert.equal(opened.files["b.webp"].date.toISOString(), "2027-01-02T00:30:10.000Z"); // Tbilisi's clock

  delete process.env.CLOUDINARY_API_SECRET; // missing keys: no request, a clear message
  const before = calls.length;
  await deleteImages([`${cdn}v1/gvewvie/events/a.jpg`]);
  assert.equal(calls.length, before);
  assert.match(logged.join(), /CLOUDINARY_\* keys are missing/);
  console.log("upload checks ok");
}

void main();
