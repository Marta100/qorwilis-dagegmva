// Run: npx tsx --env-file=.env.local scripts/check-mongo-store.ts
// Exercises the MongoDB adapter against MONGODB_URI in a throwaway database (gvewvie_check), then drops it.
import assert from "node:assert";
import { MongoClient } from "mongodb";

async function main() {
  assert.ok(process.env.MONGODB_URI, "MONGODB_URI is not set");
  process.env.MONGODB_DB = "gvewvie_check";
  const { getStore, storageMode } = await import("../src/lib/data/store");
  const { isDuplicateKey } = await import("../src/lib/data/mongo");
  const db = getStore();
  assert.equal(storageMode(), "mongo");

  try {
    assert.equal(await db.categories.count({}), 7, "categories seeded");

    const u = await db.users.insert({ name: "Test", email: "check@example.com", role: "host", providers: ["password"], favorites: [] });
    assert.match(u._id, /^[a-f0-9]{24}$/);
    assert.equal((await db.users.findById(u._id))?.email, "check@example.com");
    await assert.rejects(
      db.users.insert({ name: "Dup", email: "check@example.com", role: "host", providers: ["password"], favorites: [] }),
      (e) => isDuplicateKey(e),
    );

    const e = await db.events.insert({ owner: u._id, title: "Wedding", type: "wedding" } as never);
    await db.events.insert({ owner: u._id, title: "Birthday", type: "birthday" } as never);
    assert.equal((await db.events.find({ owner: u._id }, { sort: { title: 1 } }))[0].title, "Birthday");
    assert.equal((await db.events.find({ title: { $regex: "wed" } })).length, 1, "$regex is case-insensitive");
    assert.equal(await db.events.count({ type: { $in: ["wedding", "christening"] } }), 1);
    assert.equal(await db.events.count({ type: { $ne: "wedding" }, owner: u._id }), 1);
    assert.equal(await db.events.count({ owner: u._id, title: undefined }), 2, "undefined conditions are ignored");

    assert.equal(await db.events.update({ _id: e._id }, { title: "Renamed", hosts: undefined } as never), 1);
    const renamed = await db.events.findById(e._id);
    assert.equal(renamed?.title, "Renamed");
    assert.ok(!("hosts" in renamed!), "undefined fields are removed");

    await db.users.update({ _id: u._id }, { favorites: ["v1"] });
    assert.equal(await db.users.count({ favorites: "v1" }), 1, "array field contains value");

    assert.equal(await db.events.remove({ owner: u._id }), 2);
    console.log("mongo store ok");
  } finally {
    const c = new MongoClient(process.env.MONGODB_URI);
    await c.db("gvewvie_check").dropDatabase();
    await c.close();
  }
}

main().then(
  () => process.exit(0), // the store's shared client would keep the process alive
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
