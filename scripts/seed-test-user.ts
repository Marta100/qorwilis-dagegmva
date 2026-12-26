// Creates one clearly marked test user, or removes it with --remove. Safe to run again: it never makes a second one.
// Needs E2E_MONGODB_URI and always writes to the database "gvewvie_e2e", never to the site's own database.
//   npx tsx scripts/seed-test-user.ts [--remove]
import assert from "node:assert";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { MongoClient } from "mongodb";
import { newId } from "../src/lib/data/util";

const DB = "gvewvie_e2e";
const TEST_USER = { email: "e2e-audit+seed@example.test", isTestUser: true };

async function main() {
  const uri = process.env.E2E_MONGODB_URI;
  assert.ok(uri, "Set E2E_MONGODB_URI to a test cluster's connection string (MONGODB_URI is ignored on purpose).");
  assert.notEqual(process.env.MONGODB_DB, DB, `MONGODB_DB is "${DB}": the site itself uses that database, so nothing was written.`);
  const client = new MongoClient(uri);
  try {
    const users = client.db(DB).collection<{ _id: string; email: string; passwordHash: string }>("users");
    if (process.argv.includes("--remove")) {
      console.log(`removed ${(await users.deleteMany(TEST_USER)).deletedCount} test user(s) from ${DB}.users`);
      return;
    }
    await users.createIndex({ email: 1 }, { unique: true });
    // Set E2E_TEST_PASSWORD to sign in as this user; otherwise the password is random and thrown away.
    const password = process.env.E2E_TEST_PASSWORD || randomBytes(24).toString("base64url");
    await users.updateOne(
      TEST_USER,
      {
        $set: { passwordHash: await bcrypt.hash(password, 10) },
        $setOnInsert: { _id: newId(), name: "E2E Audit", role: "host", providers: ["password"], favorites: [], createdAt: new Date().toISOString() },
      },
      { upsert: true },
    );
    const found = await users.find(TEST_USER).toArray();
    assert.equal(found.length, 1);
    assert.ok(await bcrypt.compare(password, found[0].passwordHash));
    console.log(`ok: ${DB}.users has one document for ${JSON.stringify(TEST_USER)}`);
  } finally {
    await client.close();
  }
}

main().catch((e: Error) => {
  console.error(e.message);
  process.exitCode = 1;
});
