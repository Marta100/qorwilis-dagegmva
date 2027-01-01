// Run: npx tsx --conditions=react-server scripts/check-admin.ts — admin panel forms, filters, saving and deleting, in server memory only (no database, no network, no data.json writes).
import assert from "node:assert";
import { readFileSync } from "node:fs";
import type { AdminCollection, AdminField } from "../src/lib/admin-schema";

// Before any src module loads (they are imported in main), so nothing here can reach real data.
Object.assign(process.env, { DATA_MODE: "memory", MONGODB_URI: "", CLOUDINARY_URL: "", CLOUDINARY_CLOUD_NAME: "", CLOUDINARY_API_KEY: "", CLOUDINARY_API_SECRET: "" });
// admin-view pulls in the icons, which need the browser's React; nothing is drawn here.
require.cache[require.resolve("lucide-react")] = { exports: {} } as NodeJS.Module;
globalThis.fetch = (async () => assert.fail("no network here")) as typeof fetch;

type Values = Record<string, unknown>;
/** Posted the way the browser does it: a switch sends "on" or nothing, lists send JSON, ticked choices repeat. */
function form(values: Values, fields: AdminField[] = []) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) {
    if (fields.find((f) => f.key === k)?.kind === "refs") for (const x of v as string[] ?? []) fd.append(k, x);
    else if (typeof v === "boolean") { if (v) fd.append(k, "on"); }
    else fd.append(k, v && typeof v === "object" ? JSON.stringify(v) : String(v ?? ""));
  }
  return fd;
}

async function main() {
  const dataFile = readFileSync("data/data.json", "utf8");
  const { ADMIN, ADMIN_COLLECTIONS, AdminFieldError, buildFilter, isAdminCollection, nest, parseForm } = await import("../src/lib/admin-schema");
  const { PAGE_SIZE, collectionStats, getRecord, hasCollection, listRecords, refOptions, removeRecord, saveRecord } = await import("../src/lib/adminService");
  const { loadForm, optionLabel } = await import("../src/lib/admin-view");
  const { getStore, storageMode } = await import("../src/lib/data/store");
  const { mongoStore } = await import("../src/lib/data/mongo");
  const { DICTS } = await import("../src/lib/i18n");
  const { default: bcrypt } = await import("bcryptjs");
  assert.equal(storageMode(), "memory");
  const db = getStore();
  for (const name of ["users", "vendors", "reviews", "events", "rsvps", "photos"] as const) await db[name].remove({});
  const wrongField = (key: string) => (e: unknown) => e instanceof AdminFieldError && e.key === key;

  // ---------- Texts: everything has a name in both languages ----------
  for (const [locale, t] of Object.entries(DICTS)) {
    const label = (where: string, f: AdminField) => {
      assert.ok(t.admin.fields[f.key as keyof typeof t.admin.fields], `${locale}: no label for ${where}.${f.key}`);
      f.sub?.forEach((s) => label(`${where}.${f.key}`, s));
    };
    for (const name of ADMIN_COLLECTIONS) {
      assert.ok(t.admin.collections[name], `${locale}: ${name}`);
      const named = (f: AdminField) => {
        for (const o of f.options ?? []) // file types are shown as they are
          if (name !== "files") assert.notEqual(optionLabel(t, locale as "ka" | "en", name, f.key, o), o, `${locale}: no text for ${name}.${f.key} "${o}"`);
        f.sub?.forEach(named);
      };
      ADMIN[name].fields.forEach((f) => { label(name, f); named(f); });
    }
  }
  assert.ok(!isAdminCollection("constructor") && !isAdminCollection("__proto__"));
  assert.ok(!hasCollection("files"));

  // ---------- parseForm ----------
  const parse = (f: Partial<AdminField> & { kind: AdminField["kind"] }, v: unknown, creating = true) => {
    const field = { key: "x", ...f };
    return parseForm([field], form({ x: v }, [field]), creating).x;
  };
  const accepts: [Partial<AdminField> & { kind: AdminField["kind"] }, unknown, unknown][] = [
    [{ kind: "text" }, "  hi ", "hi"], [{ kind: "text" }, " ", undefined], [{ kind: "text", blank: true }, "", ""],
    [{ kind: "area" }, "<b>", "<b>"], [{ kind: "email" }, " A@B.Ge ", "a@b.ge"], [{ kind: "slug" }, "My-Slug", "my-slug"],
    [{ kind: "password", min: 8 }, " 1234567", " 1234567"], [{ kind: "color" }, "#A0b1C2", "#A0b1C2"], [{ kind: "time" }, "9:30", "09:30"],
    [{ kind: "url" }, "http://a.ge/x", "http://a.ge/x"], [{ kind: "image" }, "/files/a-1.webp", "/files/a-1.webp"], [{ kind: "image" }, "https://a.ge/x.jpg", "https://a.ge/x.jpg"],
    [{ kind: "number" }, "10,5", 10.5], [{ kind: "number", max: 5, int: true }, "5", 5], [{ kind: "url", https: true }, "https://a.ge/x", "https://a.ge/x"], [{ kind: "number", blank: true }, "", 0], [{ kind: "number" }, "", undefined],
    [{ kind: "bool" }, true, true], [{ kind: "bool" }, false, false], [{ kind: "bool", defaultOn: true }, true, undefined], [{ kind: "bool", defaultOn: true }, false, false],
    [{ kind: "select", options: ["a"] }, "a", "a"], [{ kind: "datetime" }, "2026-05-10T01:30", "2026-05-09T21:30:00.000Z"],
    [{ kind: "ref", ref: "users" }, "abc", "abc"],
    [{ kind: "refs", ref: "vendors" }, ["a".repeat(24), "a".repeat(24), "$ne", "b".repeat(24)], ["a".repeat(24), "b".repeat(24)]],
    [{ kind: "images" }, ["/files/a.webp"], ["/files/a.webp"]], [{ kind: "images" }, "", []],
    [{ kind: "rows", sub: [{ key: "n", kind: "number" }, { key: "on", kind: "bool" }] }, [{ n: 0, on: false, evil: 1 }, { on: true }], [{ n: 0, on: false }, { on: true }]],
  ];
  for (const [f, input, stored] of accepts) assert.deepEqual(parse(f, input), stored, `${f.kind} ${JSON.stringify(input)}`);
  const rows = { kind: "rows", max: 2, sub: [{ key: "title", kind: "text", required: true, max: 5 }, { key: "n", kind: "number" }] } satisfies Partial<AdminField>;
  const refuses: [Partial<AdminField> & { kind: AdminField["kind"] }, unknown[]][] = [
    [{ kind: "text", required: true, max: 3 }, ["", "  ", "abcd"]], [{ kind: "text" }, ["x".repeat(1001)]], [{ kind: "area", max: 5 }, ["123456"]],
    [{ kind: "email" }, ["nope", "a@b", "a@b.ge, c@d.ge", "<a@b.ge>"]], [{ kind: "slug" }, ["a", "a b", "../x", "ქართ", "x".repeat(41)]],
    [{ kind: "password", min: 8, max: 200, required: true }, ["", "1234567", "x".repeat(201)]], [{ kind: "color" }, ["red", "#fff", "#12345g", "#123456;x:url(//a)"]],
    [{ kind: "time" }, ["25:00", "9:99", "noon"]], [{ kind: "url" }, ["javascript:alert(1)", "data:text/html,x", "ftp://a.ge", "a.ge", "//a.ge"]],
    [{ kind: "image" }, ["javascript:alert(1)", "http://a.ge/x.jpg", "/files/../../etc", "/etc/passwd", "data:image/png;base64,AA", `https://a.ge/${"x".repeat(1000)}`]],
    [{ kind: "number", max: 10 }, ["-1", "11", "ten", "Infinity", "NaN", "1 2"]], [{ kind: "number", min: 2 }, ["1"]], [{ kind: "number", int: true }, ["1.5", "1,5"]], [{ kind: "url", https: true }, ["http://a.ge", "javascript:alert(1)"]],
    [{ kind: "select", options: ["a"] }, ["b", "A", "constructor"]], [{ kind: "select", options: ["a"], required: true }, [""]],
    [{ kind: "datetime" }, ["2026-13-01T10:00", "2026-01-01", "tomorrow", "2026-01-01T25:00", "2026-01-01T10:00:00Z", "2026-02-30T10:00"]],
    [{ kind: "images", max: 2 }, [["javascript:alert(1)"], [""], [null], ["/files/a", "/files/b", "/files/c"], "{bad", "{}", "null", "\"/files/a\""]],
    [rows, ["{bad", "{}", "7", "null", [null], ["x"], [{ title: "" }], [{ title: "123456" }], [{ title: "a", n: -1 }], [{ title: "a", n: "x" }], [1, 2, 3].map(() => ({ title: "a" }))]],
  ];
  for (const [f, inputs] of refuses) for (const v of inputs) assert.throws(() => parse(f, v), wrongField("x"), `${f.kind} ${JSON.stringify(v)?.slice(0, 60)}`);
  assert.equal(parse({ kind: "password", required: true, min: 8 }, "", false), undefined, "an empty password keeps the current one");
  assert.throws(() => parse({ kind: "password", required: true, min: 8 }, "short", false), wrongField("x"));
  // Fixed and read-only fields are not even looked at.
  assert.deepEqual(parseForm([{ key: "a", kind: "readonly" }, { key: "b", kind: "text", createOnly: true }], form({ a: "1", b: "2", passwordHash: "3" }), false), {});
  assert.deepEqual(parseForm([{ key: "a", kind: "readonly" }, { key: "b", kind: "text", createOnly: true }], form({ a: "1", b: "2" }), true), { b: "2" });
  assert.deepEqual(ADMIN_COLLECTIONS.flatMap((n) => ADMIN[n].fields.flatMap((f) => [f, ...(f.sub ?? [])])).filter((f) => f.int).map((f) => f.key).sort(),
    ["capacity", "expectedGuests", "monthsBefore", "order", "package.includedAdults", "package.includedKids", "priceFrom", "priceTo"]);
  // Rows keep their own id; a made-up one is replaced.
  const ids = parse({ ...rows, ids: true }, [{ _id: "c".repeat(24), title: "a" }, { _id: "$x", title: "b" }]) as { _id: string }[];
  assert.equal(ids[0]._id, "c".repeat(24));
  assert.match(ids[1]._id, /^[a-f0-9]{24}$/);

  // ---------- nest ----------
  const gift = { gift: { iban: "old", title: "Trip", extra: 1 } };
  assert.deepEqual(nest({ "gift.iban": "new", "gift.title": undefined, name: "n" }, gift), { gift: { iban: "new", extra: 1 }, name: "n" });
  assert.deepEqual(gift, { gift: { iban: "old", title: "Trip", extra: 1 } }, "the old record is not changed");
  assert.deepEqual(nest({ "colors.a": undefined }, { colors: { a: "x" } }), { colors: undefined });
  assert.deepEqual(nest({ "a.x": 1, "a.y": 2, list: [] }), { a: { x: 1, y: 2 }, list: [] });

  // ---------- buildFilter ----------
  const filterOf = (name: AdminCollection, q: Record<string, string>) => buildFilter(ADMIN[name].fields, (k) => q[k] ?? "");
  assert.deepEqual(filterOf("users", { name: " a.*(b ", role: "admin", createdAtFrom: "2026-05-10", createdAtTo: "2026-05-10" }), {
    name: { $regex: "a\\.\\*\\(b" }, role: "admin", createdAt: { $gte: "2026-05-09T20:00:00.000Z", $lte: "2026-05-10T19:59:59.999Z" },
  });
  assert.deepEqual(filterOf("users", { role: "root", password: "x", passwordHash: "x", $where: "1", createdAtFrom: "10/05/2026", createdAtTo: "2026-99-99" }), {});
  assert.deepEqual(filterOf("users", { createdAtFrom: "2026-02-30" }), {}, "a day that does not exist is ignored");
  assert.deepEqual(filterOf("reviews", { rating: "5", hidden: "no" }), { rating: 5, hidden: { $ne: true } });
  assert.deepEqual(filterOf("vendors", { featured: "yes", category: "venues" }), { featured: true, category: "venues" });
  assert.equal((filterOf("users", { name: "x".repeat(500) }).name as { $regex: string }).$regex.length, 100);

  // ---------- Create and edit, every collection ----------
  const admin = { userId: "", locale: "en" as const };
  const save = (name: AdminCollection, id: string | null, values: Values) => saveRecord(name, id, form(values, ADMIN[name].fields), admin);
  const create = async (name: AdminCollection, values: Values) => (await save(name, null, values)).id;
  /** What the edit form sends when only `change` was touched. */
  const edit = async (name: AdminCollection, id: string, change: Values = {}) => {
    const { values, version } = await loadForm(DICTS.en, "en", name, await getRecord(name, id));
    return save(name, id, { ...values, _version: version, ...change });
  };

  const adminId = (admin.userId = await create("users", { name: "Boss", email: "Boss@Example.com", role: "admin", password: "password1" }));
  const host = await create("users", { name: "Host", email: "host@example.com", role: "host", password: "password1" });
  const owner = await create("users", { name: "Owner", email: "owner@example.com", role: "vendor", password: "password1", photoUrl: "/files/owner.webp" });
  const u = (await db.users.findById(host))!;
  assert.ok(await bcrypt.compare("password1", u.passwordHash!));
  assert.ok(!("password" in u));
  assert.deepEqual([u.providers, u.favorites], [["password"], []]);

  const category = await create("categories", { "name.ka": "ტესტი", slug: "test-cat", order: "99" });
  const vendorValues = { name: "Hall", category: "test-cat", city: "tbilisi", status: "approved", "short.ka": "მოკლე", "description.ka": "სრული" };
  const vendor = await create("vendors", { ...vendorValues, owner, website: "hall.ge", facebook: "hall", instagram: "@hall", photos: ["/files/v1.webp", "/files/v2.webp"], services: [{ name: "Room", price: "5" }], coverUrl: "/files/cover.webp" });
  const v = (await db.vendors.findById(vendor))!;
  assert.deepEqual([v.website, v.facebook, v.instagram, v.ratingAvg, v.isDemo, v.services], ["https://hall.ge/", "https://facebook.com/hall", "hall", 0, false, [{ name: "Room", price: 5 }]]);

  const eventValues = { title: "Party", owner: host, type: "wedding", plan: "free", date: "2027-05-10T18:00", template: "royal", envelope: true, "gift.bank": "tbc", "package.babiesFree": true };
  const event = await create("events", { ...eventValues, "gift.iban": "ge29 nb00 0000 0101 9049 17", "gift.enabled": true, selectedVendors: [vendor, "d".repeat(24)], timeline: [{ time: "", title: "Toast" }], coverUrl: "/files/event.webp" });
  const e = (await db.events.findById(event))!;
  assert.deepEqual([e.date, e.template, e.gift.iban, e.selectedVendors, e.timeline], ["2027-05-10T14:00:00.000Z", "royal", "GE29NB0000000101904917", [vendor], [{ time: "", title: "Toast" }]]);
  assert.ok(e.summaryToken && e.budget.length && e.checklist.length, "a new event gets its link and starting lists");
  const typed = (await db.events.findById(await create("events", { ...eventValues, title: "Own budget", budget: [{ title: "Cake", planned: "10" }] })))!;
  assert.deepEqual(typed.budget.map((b) => [b.title, b.planned, b.spent]), [["Cake", 10, 0]]);

  const rsvp = await create("rsvps", { name: "Guest", event, status: "yes", ageGroup: "adult", source: "guest", members: [{ name: "Kid", ageGroup: "under6" }] });
  const photo = await create("photos", { url: "/files/album.webp", event });
  const review = await create("reviews", { vendor, user: host, rating: "4", text: "ok" });
  assert.equal((await db.rsvps.findById(rsvp))!.source, "host");
  assert.equal((await db.reviews.findById(review))!.userName, "Host");

  // Opening a record and saving it untouched changes nothing, hidden fields included.
  await db.events.update({ _id: event }, { coverCrop: { x: 1, y: 2, scale: 1, rotate: 0 }, planRequest: { plan: "p100", requestedAt: "2026-01-01" } });
  await db.rsvps.update({ _id: rsvp }, { deviceId: "device" });
  await db.users.update({ _id: host }, { googleId: "google" });
  const records: [AdminCollection, string][] = [["users", host], ["events", event], ["rsvps", rsvp], ["photos", photo], ["vendors", vendor], ["categories", category], ["reviews", review]];
  assert.deepEqual(records.map(([n]) => n).sort(), ADMIN_COLLECTIONS.filter((n) => !ADMIN[n].viewOnly).sort(), "every collection is covered");
  for (const [name, id] of records) {
    const stored = async () => JSON.parse(JSON.stringify(await db[name as "users"].findById(id))) as Values; // leaves undefined out
    const before = await stored();
    // Secrets and other hidden fields never leave the service.
    const known = new Set(["_id", ...ADMIN[name].fields.map((f) => f.key.split(".")[0])]);
    for (const d of [(await getRecord(name, id))!, ...(await listRecords(name, () => "")).docs]) assert.deepEqual(Object.keys(d).filter((k) => !known.has(k)), [], name);
    for (const secret of ["passwordHash", "googleId", "summaryToken", "deviceId"]) assert.ok(!known.has(secret), secret);
    assert.deepEqual(await edit(name, id), { id, replaced: [] });
    assert.deepEqual({ ...(await stored()), updatedAt: 0 }, { ...before, updatedAt: 0 }, name);
  }

  // A form opened before someone else's change is refused; without a version there is no check.
  const old = await loadForm(DICTS.en, "en", "users", await getRecord("users", host));
  await db.users.update({ _id: host }, { name: "Changed meanwhile" });
  await assert.rejects(save("users", host, { ...old.values, _version: old.version }), wrongField("_version"));
  await assert.rejects(save("users", host, { ...old.values, _version: "" }), wrongField("_version"));
  assert.equal((await db.users.findById(host))!.name, "Changed meanwhile");
  await save("users", host, old.values);
  assert.equal((await db.users.findById(host))!.name, "Host");

  await edit("users", host, { name: "Hosty", passwordHash: "evil", createdAt: "evil", googleId: "evil" });
  const edited = (await db.users.findById(host))!;
  assert.deepEqual(edited, { ...u, name: "Hosty", googleId: "google" }, "a kept password, and nothing outside the form");
  await edit("users", host, { password: "password2" });
  assert.ok(await bcrypt.compare("password2", (await db.users.findById(host))!.passwordHash!));

  assert.deepEqual((await edit("events", event, { type: "corporate", title: "Renamed", coverUrl: "/files/new.webp", plan: "p250", envelope: false, "colors.primary": "#112233" })).replaced, ["/files/event.webp"]);
  const e2 = (await db.events.findById(event))!;
  assert.deepEqual([e2.type, e2.title, e2.coverCrop, e2.planRequest, e2.envelope, e2.colors, e2.gift.iban], ["wedding", "Renamed", undefined, undefined, false, { primary: "#112233" }, e.gift.iban]);
  await edit("rsvps", rsvp, { source: "guest", event: typed._id, status: "no" });
  const r2 = (await db.rsvps.findById(rsvp))!;
  assert.deepEqual([r2.source, r2.event, r2.status, r2.deviceId], ["host", event, "no", "device"]);
  assert.deepEqual((await edit("vendors", vendor, { photos: ["/files/v2.webp"], status: "rejected", rejectReason: "blurry", featured: true, featuredRequested: true })).replaced, ["/files/v1.webp"]);
  assert.deepEqual([(await db.vendors.findById(vendor))!.rejectReason, (await db.vendors.findById(vendor))!.featuredRequested], ["blurry", undefined]);
  await edit("vendors", vendor, { status: "approved" });
  assert.equal((await db.vendors.findById(vendor))!.rejectReason, undefined);
  assert.deepEqual((await edit("photos", photo, { url: "/files/album2.webp" })).replaced, ["/files/album.webp"]);

  // ---------- Refused ----------
  const refused = (key: string, p: Promise<unknown>) => assert.rejects(p, wrongField(key), key);
  await refused("email", create("users", { name: "X", email: "BOSS@example.com", role: "host", password: "password1" }));
  await refused("email", edit("users", host, { email: "owner@example.com" }));
  await refused("password", create("users", { name: "X", email: "x@example.com", role: "host" }));
  await refused("role", edit("users", adminId, { role: "host" }));
  await edit("users", adminId, { name: "Still admin" });
  await refused("slug", create("categories", { "name.ka": "x", slug: "TEST-cat" }));
  await refused("owner", create("vendors", { ...vendorValues, owner })); // one profile per account
  await refused("owner", create("vendors", { ...vendorValues, owner: "d".repeat(24) }));
  await refused("category", create("vendors", { ...vendorValues, category: "nowhere" }));
  await refused("website", edit("vendors", vendor, { website: "javascript:alert(1)" }));
  await refused("facebook", edit("vendors", vendor, { facebook: "https://evil.ge/facebook.com" }));
  await refused("instagram", edit("vendors", vendor, { instagram: "a b" }));
  await refused("phone", edit("vendors", vendor, { phone: "call me" }));
  await refused("owner", create("events", { ...eventValues, owner: "$ne" }));
  await refused("gift.iban", edit("events", event, { "gift.iban": "GE00" }));
  await edit("events", event, { "gift.iban": "GE00", "gift.enabled": false }); // not shown to guests, so not checked
  assert.deepEqual([(await db.events.findById(event))!.gift.iban, (await db.events.findById(event))!.gift.enabled], ["GE00", false]);
  await refused("package.mode", edit("events", event, { "package.mode": "kidsCenter" }));
  await refused("videoUrl", edit("events", event, { videoUrl: "javascript:alert(1)" }));
  await refused("gift.fee", create("events", { ...eventValues, type: "corporate", "gift.enabled": true }));
  await refused("user", create("reviews", { vendor, user: host, rating: "5" })); // one review per person
  await refused("rating", create("reviews", { vendor, user: owner, rating: "6" }));
  await refused("event", create("rsvps", { name: "x", event: "d".repeat(24), status: "yes", ageGroup: "adult" }));
  await assert.rejects(save("users", "d".repeat(24), {}), /Not found/);
  await assert.rejects(save("files", null, {}), /Not found/);

  // ---------- Category, rating ----------
  await edit("categories", category, { slug: "renamed", "name.en": "Test" }); // the slug is fixed: businesses point to it
  assert.deepEqual([(await db.categories.findById(category))!.slug, (await db.categories.findById(category))!.name.en], ["test-cat", "Test"]);
  assert.deepEqual(await removeRecord("categories", category, adminId), { error: "inUse" });

  const rating = async () => { const x = (await db.vendors.findById(vendor))!; return [x.ratingAvg, x.ratingCount]; };
  assert.deepEqual(await rating(), [4, 1]);
  const second = await create("reviews", { vendor, user: owner, rating: "1" });
  assert.deepEqual(await rating(), [2.5, 2]);
  await edit("reviews", second, { rating: "2" });
  assert.deepEqual(await rating(), [3, 2]);
  await edit("reviews", second, { hidden: true });
  assert.deepEqual(await rating(), [4, 1]);
  await edit("reviews", second, { hidden: false });
  assert.deepEqual(await rating(), [3, 2]);
  await removeRecord("reviews", second, adminId);
  assert.deepEqual(await rating(), [4, 1]);

  // ---------- Table, filters, pages, dashboard ----------
  const list = (name: AdminCollection, q: Record<string, string> = {}) => listRecords(name, (k) => q[k] ?? "");
  for (let i = 0; i < PAGE_SIZE * 2; i++)
    await db.rsvps.insert({ event: typed._id, name: i ? `Guest ${i}` : "A.B (c)+[d]", ageGroup: "adult", status: "pending", members: [], source: "guest", createdAt: "2020-01-01T00:00:00.000Z" }); // same moment: the order must still hold
  const pages = await Promise.all(["", "2", "3"].map((page) => list("rsvps", { page })));
  assert.deepEqual(pages.map((p) => [p.docs.length, p.page, p.pages, p.total]), [[PAGE_SIZE, 1, 3, PAGE_SIZE * 2 + 1], [PAGE_SIZE, 2, 3, PAGE_SIZE * 2 + 1], [1, 3, 3, PAGE_SIZE * 2 + 1]]);
  assert.equal(new Set(pages.flatMap((p) => p.docs.map((d) => d._id))).size, PAGE_SIZE * 2 + 1, "no guest twice or missing");
  for (const [page, shown] of [["99", 3], ["Infinity", 3], ["0", 1], ["-4", 1], ["x", 1], ["2.9", 2]] as const) assert.equal((await list("rsvps", { page })).page, shown, page);
  assert.deepEqual([(await list("rsvps", { name: "zzz", page: "5" })).page, (await list("rsvps", { name: "zzz" })).pages], [1, 1]);
  assert.equal((await list("rsvps", { name: "a.b (C)+[" })).total, 1);
  assert.equal((await list("rsvps", { name: ".*" })).total, 0);
  assert.equal((await list("rsvps", { event, status: "no" })).total, 1);
  assert.equal((await list("categories", { "name.ka": "ტესტ" })).total, 1);
  // Tbilisi's day: 00:00 there is 20:00 UTC the day before.
  await db.photos.insert({ event, url: "/files/a.webp", createdAt: "2021-05-09T20:00:00.000Z" });
  await db.photos.insert({ event, url: "/files/b.webp", createdAt: "2021-05-10T19:59:59.999Z" });
  await db.photos.insert({ event, url: "/files/c.webp", createdAt: "2021-05-10T20:00:00.000Z" });
  assert.equal((await list("photos", { createdAtFrom: "2021-05-10", createdAtTo: "2021-05-10" })).total, 2);
  assert.equal((await list("photos", { createdAtTo: "2021-05-09" })).total, 0);
  // Never requested VIP: nothing is stored, and that counts as "no".
  assert.deepEqual([(await list("vendors", { featuredRequested: "no" })).total, (await list("vendors", { featuredRequested: "yes" })).total], [1, 0]);
  const stats = await collectionStats("rsvps");
  assert.deepEqual([stats.days.length, stats.days.at(-1)!.n, stats.days.reduce((n, d) => n + d.n, 0)], [14, 1, 1], "today is the last column");
  // Tbilisi midnight splits the days: 20:00 UTC yesterday is already today.
  const today = stats.days.at(-1)!.date, midnight = Date.parse(`${today}T00:00:00+04:00`);
  const before = (await collectionStats("photos")).days;
  for (const ms of [midnight, midnight - 1]) await db.photos.insert({ event, url: "/files/d.webp", createdAt: new Date(ms).toISOString() });
  const after = (await collectionStats("photos")).days;
  await db.photos.remove({ url: "/files/d.webp" });
  assert.deepEqual([after.at(-1)!.n - before.at(-1)!.n, after.at(-2)!.n - before.at(-2)!.n], [1, 1]);
  assert.deepEqual([stats.total, stats.week, stats.groups], [PAGE_SIZE * 2 + 1, 1, [{ value: "yes", n: 0 }, { value: "no", n: 1 }, { value: "pending", n: PAGE_SIZE * 2 }]]);
  assert.equal((await collectionStats("reviews")).groups.find((g) => g.value === "4")!.n, 1);
  assert.ok((await refOptions("categories", "en")).some((o) => o.value === "test-cat"));

  // ---------- Deleting ----------
  assert.deepEqual(await removeRecord("users", adminId, adminId), { error: "self" });
  assert.ok(await db.users.findById(adminId));
  assert.deepEqual(await removeRecord("users", "d".repeat(24), adminId), { photos: [] });
  const urls = async (p: ReturnType<typeof removeRecord>) => (await p as { photos: (string | undefined)[] }).photos.filter(Boolean).sort();

  // An event takes its guests and photos, not another event's.
  const third = await create("events", { ...eventValues, title: "Third", coverUrl: "/files/third.webp" });
  await create("rsvps", { name: "x", event: third, status: "yes", ageGroup: "adult" });
  await create("photos", { url: "/files/t1.webp", event: third });
  assert.deepEqual(await urls(removeRecord("events", third, adminId)), ["/files/t1.webp", "/files/third.webp"]);
  assert.deepEqual([await db.events.findById(third), await db.rsvps.count({ event: third }), await db.photos.count({ event: third })], [null, 0, 0]);
  assert.deepEqual([await db.rsvps.count({ event }), await db.photos.count({ event })], [1, 4]);

  // A business takes its reviews.
  const shop = await create("vendors", { ...vendorValues, name: "Shop", coverUrl: "/files/shop.webp" });
  await create("reviews", { vendor: shop, user: host, rating: "3" });
  assert.deepEqual(await urls(removeRecord("vendors", shop, adminId)), ["/files/shop.webp"]);
  assert.deepEqual([await db.vendors.findById(shop), await db.reviews.count({ vendor: shop }), await db.reviews.count({ vendor })], [null, 0, 1]);

  // A host takes their events and reviews, and the business loses their rating; a business account takes its profile.
  assert.deepEqual(await urls(removeRecord("users", host, adminId)), ["/files/a.webp", "/files/album2.webp", "/files/b.webp", "/files/c.webp", "/files/new.webp"]);
  assert.deepEqual(await Promise.all([db.events.count(), db.rsvps.count(), db.photos.count(), db.reviews.count(), db.users.count()]), [0, 0, 0, 0, 2]);
  assert.deepEqual(await rating(), [0, 0]);
  assert.deepEqual(await urls(removeRecord("users", owner, adminId)), ["/files/cover.webp", "/files/owner.webp", "/files/v2.webp"]);
  assert.equal(await db.vendors.count(), 0);
  assert.deepEqual(await removeRecord("categories", category, adminId), { photos: [] }); // free now
  assert.equal(await db.categories.findById(category), null);

  // ---------- Photos of past events: gone 4 days after the event's day ends in Tbilisi ----------
  const { expirePhotos } = await import("../src/lib/dataService");
  const party = (date: string, coverUrl?: string) => db.events.insert({ title: "P", date, coverUrl, coverCrop: { x: 1, y: 1, scale: 1, rotate: 0 } } as never);
  const past = await party("2027-01-01T19:59:00.000Z", "/files/old.webp"); // 1 January, 23:59
  const shared = await party("2026-12-01T14:00:00.000Z", "/files/shared.webp");
  const outside = await party("2026-12-01T14:00:00.000Z", "https://example.com/x.jpg");
  const next = await party("2027-01-01T20:00:00.000Z", "/files/shared.webp"); // 2 January, 00:00
  for (const [event, url] of [[past._id, "/files/p1.webp"], [next._id, "/files/p2.webp"]]) await db.photos.insert({ event, url });
  const cover = async (e: { _id: string }) => (await db.events.findById(e._id))!.coverUrl;
  await expirePhotos(Date.parse("2027-01-05T19:59:59Z")); // 5 January, a second before midnight
  assert.deepEqual([await cover(past), await cover(shared), await db.photos.count()], ["/files/old.webp", undefined, 2]);
  assert.deepEqual((await expirePhotos(Date.parse("2027-01-05T20:00:00Z"))).sort(), ["/files/old.webp", "/files/p1.webp"]);
  assert.deepEqual([await cover(past), await cover(outside), await cover(next), await db.photos.count({ event: next._id }), await db.photos.count(), await db.events.count()],
    [undefined, "https://example.com/x.jpg", "/files/shared.webp", 1, 1, 4]);
  assert.equal((await db.events.findById(past._id))!.coverCrop, undefined);
  assert.deepEqual(await expirePhotos(Date.parse("2027-01-05T20:00:00Z")), []);

  // MongoDB would store undefined as null, and pages crash on e.g. colors: null. A stand-in for the database, no connection.
  const inserted: Values[] = [];
  (globalThis as unknown as { _mongo: unknown })._mongo = Promise.resolve({ collection: () => ({ insertOne: async (d: Values) => inserted.push(d) }) });
  await mongoStore().events.insert({ title: "x", colors: undefined, envelope: false } as never);
  assert.deepEqual(Object.keys(inserted[0]).sort(), ["_id", "createdAt", "envelope", "title"]);

  assert.equal(readFileSync("data/data.json", "utf8"), dataFile, "data.json is untouched");
  console.log("admin checks ok");
}

void main();
