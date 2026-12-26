// Run: npx tsx --conditions=react-server scripts/check-uploads.ts — photo deletion, with stand-ins for Cloudinary and MongoDB (no network).
import assert from "node:assert";

const calls: { url: string; init: RequestInit }[] = [];
let status = 200;
globalThis.fetch = (async (url: string, init: RequestInit) => {
  calls.push({ url, init });
  return new Response("{}", { status });
}) as typeof fetch;
const removed: unknown[] = [];
(globalThis as unknown as { _mongo: unknown })._mongo = Promise.resolve({ collection: (name: string) => ({ deleteMany: async (q: unknown) => removed.push([name, q]) }) });
const logged: string[] = [];
console.error = (...a: unknown[]) => void logged.push(a.join(" "));

async function main() {
  Object.assign(process.env, { MONGODB_URI: "stand-in", CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "k", CLOUDINARY_API_SECRET: "s" });
  const { deleteImages, imageId } = await import("../src/lib/upload");
  const cdn = "https://res.cloudinary.com/demo/image/upload/";

  assert.equal(imageId("/files/album-ab12.jpg"), "album-ab12.jpg");
  assert.equal(imageId(`${cdn}v17/gvewvie/events/Ab_c.jpg`), "gvewvie/events/Ab_c");
  // Never ours to delete: another account, another folder, a rewritten address, a path trick, a sample photo.
  for (const url of ["https://res.cloudinary.com/other/image/upload/v1/gvewvie/events/a.jpg", `${cdn}v1/private/a.jpg`, `${cdn}w_10/v1/gvewvie/events/a.jpg`, `${cdn}v1/gvewvie/events/a.jpg?x`, "/files/../a.jpg", "/mock/a.jpg", "https://example.com/files/a.jpg"])
    assert.equal(imageId(url), null, url);

  await deleteImages(["/files/album-ab12.jpg", ...Array.from({ length: 101 }, (_, i) => `${cdn}v1/gvewvie/album-x/p${i}.jpg`)]);
  assert.deepEqual(removed, [["files", { _id: { $in: ["album-ab12.jpg"] } }]]);
  assert.deepEqual(calls.map((c) => (c.init.body as URLSearchParams).getAll("public_ids[]").length), [100, 1]);
  assert.equal(calls[0].url, "https://api.cloudinary.com/v1_1/demo/resources/image/upload");
  assert.equal(calls[0].init.method, "DELETE");
  assert.deepEqual(logged, []);

  status = 401; // wrong keys: logged, not thrown
  await deleteImages([`${cdn}v1/gvewvie/events/a.jpg`]);
  assert.match(logged.join(), /Cloudinary 401/);

  delete process.env.CLOUDINARY_API_SECRET; // missing keys: no request, a clear message
  const before = calls.length;
  await deleteImages([`${cdn}v1/gvewvie/events/a.jpg`]);
  assert.equal(calls.length, before);
  assert.match(logged.join(), /CLOUDINARY_\* keys are missing/);
  console.log("upload checks ok");
}

void main();
