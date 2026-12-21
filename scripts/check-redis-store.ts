// Run: npx tsx scripts/check-redis-store.ts — the Redis storage mode against a fake Upstash REST server
// (it recognizes the store's three Lua scripts and runs them in JS). Covers seeding, caching, a write
// from "another instance" and a compare-and-set conflict.
import assert from "node:assert";
import { createServer } from "node:http";

const kv = new Map<string, string>();
let conflictOnce = false;
const server = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const [cmd, script, , key, ver, ...args] = JSON.parse(body) as string[];
    assert.equal(cmd, "EVAL");
    let result: unknown;
    if (script.startsWith("local v")) {
      const v = kv.get(ver) ?? "0";
      result = v === args[0] ? [v] : kv.has(key) ? [v, kv.get(key)] : [v];
    } else if (script.startsWith("if (redis")) {
      if (conflictOnce) { conflictOnce = false; kv.set(ver, String(Number(kv.get(ver)) + 1)); } // someone else wrote
      if ((kv.get(ver) ?? "0") !== args[0]) result = 0;
      else { kv.set(key, args[1]); kv.set(ver, String(Number(kv.get(ver) ?? "0") + 1)); result = Number(kv.get(ver)); }
    } else {
      if (!kv.has(key)) { kv.set(key, args[0]); kv.set(ver, "1"); }
      result = 1;
    }
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ result }));
  });
});

async function main() {
  await new Promise<void>((r) => server.listen(0, r));
  const port = (server.address() as { port: number }).port;
  process.env.KV_REST_API_URL = `http://127.0.0.1:${port}`;
  process.env.KV_REST_API_TOKEN = "test";
  delete process.env.DATA_MODE;
  const { getStore, storageMode } = await import("../src/lib/data/store");
  const db = getStore();

  assert.equal(storageMode(), "redis");
  const seeded = await db.events.count({});
  assert.ok(seeded > 0, "seeded from data.json");
  assert.equal(kv.get("gvewvie:data:ver"), "1");

  const e = await db.events.insert({ title: "redis test" } as never);
  assert.ok(await db.events.findById(e._id), "read after write");
  assert.equal(kv.get("gvewvie:data:ver"), "2");

  // Another instance adds an event: our cached copy must notice the new version.
  const doc = JSON.parse(kv.get("gvewvie:data")!);
  doc.events.push({ _id: "other-instance", title: "x" });
  kv.set("gvewvie:data", JSON.stringify(doc));
  kv.set("gvewvie:data:ver", "3");
  assert.ok(await db.events.findById("other-instance"), "sees other instance's write");

  // A write that loses the race re-reads and applies again, keeping both changes.
  conflictOnce = true;
  await db.events.update({ _id: e._id }, { title: "renamed" } as never);
  const final = JSON.parse(kv.get("gvewvie:data")!);
  assert.equal(final.events.find((x: { _id: string }) => x._id === e._id).title, "renamed");
  assert.ok(final.events.some((x: { _id: string }) => x._id === "other-instance"));
  assert.equal(final.events.length, seeded + 2);

  server.close();
  console.log("redis store ok");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
