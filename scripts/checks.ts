// Run: npx tsx scripts/checks.ts — pins hand-built Georgian dates and the guest-name rules.
import assert from "node:assert";
import { existsSync } from "node:fs";
import { buildMonths, formatEventDate, normTime, parseDay, showDay } from "../src/lib/event-utils";
import { validateFullName, validateMemberName } from "../src/lib/validation";
import { calcPackage, dropAnswered, flattenGuests, guestStats, overLimit } from "../src/lib/stats";
import { ageGroupsFor, ART_TEMPLATES, EVENT_TYPES, pkgUnder6, planFeatures, PLANS, TEMPLATES, TEMPLATES_BY_TYPE, TEST_UNLOCK_ALL_FEATURES } from "../src/lib/config";
import { ART_DESIGNS, contrast, envelopeStyle, isArt, mix, TEMPLATE_COLORS, themeStyle } from "../src/lib/theme";
import { safeNext } from "../src/lib/jwt";
import { ALBUM_LIMIT, hitLimit, UPLOAD_LIMIT } from "../src/lib/rate-limit";
import { normFacebook, normInstagram, normWebsite } from "../src/lib/vendor-links";

assert.deepStrictEqual(formatEventDate("2027-06-12T11:00:00.000Z", "ka"), { date: "შაბათი, 12 ივნისი, 2027", time: "15:00" });
// 22:30 UTC is already the next day in Tbilisi.
assert.deepStrictEqual(formatEventDate("2026-12-31T22:30:00.000Z", "ka"), { date: "პარასკევი, 1 იანვარი, 2027", time: "02:30" });
assert.strictEqual(formatEventDate("2027-06-12T11:00:00.000Z", "en").date, "Saturday, 12 June 2027");

// Event time: typed or legacy forms become "HH:MM"; non-times become "".
for (const [inp, out] of [["10.01.2027", "2027-01-10"], ["10/01/2027", "2027-01-10"], ["1-2-2027", "2027-02-01"], [" 10012027 ", "2027-01-10"], ["29.02.2028", "2028-02-29"], ["29.02.2027", ""], ["01.13.2027", ""], ["31.12.0005", ""], ["10.01.27", ""], ["10.01", ""], ["10.01.2027 18:00", ""], ["", ""]]) assert.equal(parseDay(inp), out, inp);
for (const [inp, out] of [["10.01.2027 18:00", "2027-01-10T18:00"], ["100120271800", "2027-01-10T18:00"], ["10.1.2027, 9:30", "2027-01-10T09:30"], ["10.01.2027", ""], ["10.01.2027 25:00", ""]]) assert.equal(parseDay(inp, true), out, inp);
assert.deepEqual(["2027-01-10", "2027-01-10T18:00", ""].map(showDay), ["10.01.2027", "10.01.2027 18:00", ""]);
for (const [inp, out] of [["18:00", "18:00"], ["18.00", "18:00"], ["1800", "18:00"], ["930", "09:30"], ["9", "09:00"], [" 7:05 ", "07:05"], ["24:00", ""], ["18:60", ""], ["საღამოს", ""], ["", ""]]) assert.equal(normTime(inp), out, inp);

assert.equal(validateFullName("გ. ბერიძე"), null); // initial with a dot
assert.equal(validateMemberName("ბებო"), null); // one-word member name
assert.equal(validateMemberName("ლუკა (5)"), null); // age note
assert.equal(validateFullName("ნინო"), "twoWords");
assert.equal(validateFullName("asdf qwer"), "gibberish"); // soft: the guest can confirm it
// Wedding rule: guests under 6 take no seat in headcount, plan limit or package.
const at = "2027-01-01T00:00:00.000Z";
const rows = flattenGuests([{ _id: "r1", event: "e", name: "ნინო ბერიძე", ageGroup: "adult", status: "yes", source: "guest", createdAt: at,
  members: [{ name: "ლუკა", ageGroup: "under6" }, { name: "ანა", ageGroup: "child6_10" }] }]);
const st = guestStats(rows, true);
assert.equal(st.counted, 2);
assert.equal(st.kidsYes, 2);
assert.equal(overLimit(rows, "free", true), 0);
// A wedding retyped as a birthday: the under-6 guest takes a seat again.
assert.equal(guestStats(rows, false).counted, 3);
assert.equal(calcPackage(guestStats(rows, false), { basePrice: 0, includedAdults: 0, includedKids: 0, extraAdult: 0, extraKid: 0, babiesFree: false }).kids, 2);
// Christening: under 6 takes no paid package seat (6-10 does), but still counts toward the plan limit.
{
  const ch = flattenGuests([{ _id: "c1", event: "e", name: "ნინო ბერიძე", ageGroup: "adult", status: "yes", source: "guest", createdAt: at,
    members: [{ name: "ლუკა", ageGroup: "under6" }, { name: "ანა", ageGroup: "child6_10" }] }]);
  const st = guestStats(ch, false, true);
  const pkg = { basePrice: 50, includedAdults: 0, includedKids: 0, extraAdult: 0, extraKid: 0, babiesFree: false };
  assert.equal(calcPackage(st, pkg).kids, 1);
  assert.equal(calcPackage(st, { ...pkg, mode: "perGuest" }).total, 2 * 50);
  assert.equal(st.counted, 3);
  assert.ok(pkgUnder6("engagement") && pkgUnder6("christening") && !pkgUnder6("wedding") && !pkgUnder6("birthday"));
  assert.equal(calcPackage(guestStats(ch, false), { ...pkg, mode: "perGuest" }).total, 3 * 50); // other types: everyone pays
}
// Corporate: one employee per answer, everyone attending counts as an employee (no children, no kid limits).
{
  assert.deepStrictEqual(ageGroupsFor("corporate"), ["adult"]);
  const co = flattenGuests([{ _id: "k1", event: "e", name: "ნინო ბერიძე", ageGroup: "adult", status: "yes", source: "guest", createdAt: at,
    members: [{ name: "ლუკა", ageGroup: "child4_10" }] }]); // legacy answer with a child
  const r = calcPackage(guestStats(co, false), { basePrice: 40, includedAdults: 0, includedKids: 1, extraAdult: 0, extraKid: 99, babiesFree: true, mode: "perGuest" }, true);
  assert.equal(r.adults, 2);
  assert.equal(r.kids, 0);
  assert.equal(r.total, 2 * 40);
}
// Kids center (birthdays): children × price + parents' order; 0-3 free when babiesFree; no limits.
{
  const kc = { mode: "kidsCenter" as const, basePrice: 30, parentsOrder: 80, includedAdults: 1, includedKids: 1, extraAdult: 0, extraKid: 0, babiesFree: true };
  const r = calcPackage(guestStats(rows, false), kc);
  assert.equal(r.total, r.kids * 30 + 80);
  assert.equal(r.level, "ok");
  assert.equal(r.extraCost, 0);
}
// Wedding: a legacy 0-3 guest is under 6, so no seat and no kid charge whatever babiesFree says.
{
  const legacy = flattenGuests([{ _id: "r2", event: "e", name: "ლუკა ბერიძე", ageGroup: "child0_3", status: "yes", source: "guest", createdAt: at, members: [] }]);
  for (const babiesFree of [true, false]) assert.equal(calcPackage(guestStats(legacy, true), { basePrice: 0, includedAdults: 0, includedKids: 0, extraAdult: 0, extraKid: 0, babiesFree }).kids, 0);
  assert.equal(guestStats(legacy, true).counted, 0);
  assert.equal(overLimit(legacy, "free", true), 0);
  assert.equal(calcPackage(guestStats(legacy, false), { basePrice: 0, includedAdults: 0, includedKids: 0, extraAdult: 0, extraKid: 0, babiesFree: true }).kids, 0);
  assert.equal(calcPackage(guestStats(legacy, false), { basePrice: 0, includedAdults: 0, includedKids: 0, extraAdult: 0, extraKid: 0, babiesFree: false }).kids, 1);
}
assert.equal(calcPackage(st, { basePrice: 100, includedAdults: 1, includedKids: 0, extraAdult: 10, extraKid: 5, babiesFree: false }).kids, 1);
// Wedding default is per guest: 2 seated guests x 50 (the under-6 guest is free); limits never add cost.
const pk = { basePrice: 50, includedAdults: 1, includedKids: 0, extraAdult: 75, extraKid: 30, babiesFree: true };
assert.equal(calcPackage(st, pk).mode, "perGuest");
assert.equal(calcPackage(st, pk).total, 100);
// Fixed: 50 for the package; 1 adult fits the 1 included, kids unlimited, so no overage.
assert.equal(calcPackage(st, { ...pk, mode: "fixed" }).total, 50);
assert.equal(calcPackage(st, { ...pk, mode: "fixed", includedAdults: 0, includedKids: 0 }).total, 50);
assert.equal(calcPackage(guestStats(rows, false), { ...pk, includedKids: 1 }).mode, "fixed"); // non-wedding default
assert.equal(calcPackage(guestStats(rows, false), { ...pk, includedKids: 1 }).total, 50 + 30); // 2 seated kids, 1 included
assert.deepStrictEqual(ageGroupsFor("birthday"), ["adult", "child0_3", "child4_10", "teen11"]); // other events unchanged
assert.deepStrictEqual(ageGroupsFor("wedding", true), ["adult"]);
// Pending: a listed guest takes no seat, and once they answer the pending entry drops out.
{
  const base = { event: "e", ageGroup: "adult" as const, source: "host" as const, createdAt: at, members: [] };
  const list = [{ ...base, _id: "p1", name: "მარიამ კაპანაძე", status: "pending" as const }, { ...base, _id: "p2", name: "დათო გელაშვილი", status: "pending" as const }];
  const pst = guestStats(flattenGuests(list), true);
  assert.equal(pst.byStatus.pending, 2);
  assert.equal(pst.counted, 0);
  assert.equal(overLimit(flattenGuests(list), "free", true), 0);
  const kept = dropAnswered([...list, { ...base, _id: "a1", name: " მარიამ კაპანაძე", status: "yes" as const, source: "guest" as const }]);
  assert.deepEqual(kept.map((r) => r._id), ["p2", "a1"]);
}

// Vendor links: optional, normalized, junk rejected.
assert.equal(normWebsite(""), "");
assert.equal(normWebsite("example.ge"), "https://example.ge/");
assert.equal(normWebsite("http://www.example.ge/menu"), "https://www.example.ge/menu");
assert.equal(normWebsite("not a site"), null);
assert.equal(normWebsite("javascript:alert(1)"), null);
assert.equal(normFacebook("gvewvie"), "https://facebook.com/gvewvie");
assert.equal(normFacebook("https://www.facebook.com/gvewvie.ge"), "https://www.facebook.com/gvewvie.ge");
assert.equal(normFacebook("https://evil.com/facebook.com"), null);
assert.equal(normInstagram("@gvewvie.ge"), "gvewvie.ge");
assert.equal(normInstagram("https://www.instagram.com/gvewvie/"), "gvewvie");
assert.equal(normInstagram("bad handle!"), null);

// Testing mode unlocks every plan's features; flag off restores the real plan. Prices never change.
assert.equal(planFeatures("free").pro, TEST_UNLOCK_ALL_FEATURES);
assert.equal(planFeatures("free").limit, TEST_UNLOCK_ALL_FEATURES ? Infinity : 30);
assert.equal(PLANS.free.price, 0);
assert.equal(PLANS.free.pro, false);

// After sign-in: only paths on this site, never another host.
assert.equal(safeNext("/vendor-panel?featured=1", "/x"), "/vendor-panel?featured=1");
for (const bad of ["//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com", "", null]) assert.equal(safeNext(bad, "/x"), "/x", String(bad));

// Rate limit: 5 requests a minute pass, the 6th starts a 15-minute block that retries don't extend.
{
  const min = 60_000;
  for (let i = 0; i < 5; i++) assert.equal(hitLimit("a", i), false);
  assert.equal(hitLimit("a", 5), true);
  assert.equal(hitLimit("b", 5), false); // other visitors are unaffected
  assert.equal(hitLimit("a", 14 * min), true);
  assert.equal(hitLimit("a", 15 * min + 5), false);
  for (let i = 0; i < 20; i++) assert.equal(hitLimit("slow", i * 15_000), false); // 4 a minute never blocks
  // Album photos: ten guests on one Wi-Fi sending ten photos each pass, then a one-minute pause.
  for (let i = 0; i < 100; i++) assert.equal(hitLimit("album", i, ALBUM_LIMIT), false);
  assert.equal(hitLimit("album", 100, ALBUM_LIMIT), true);
  assert.equal(hitLimit("album", 100 + min, ALBUM_LIMIT), false);
  for (let i = 0; i < 20; i++) assert.equal(hitLimit("upload", i, UPLOAD_LIMIT), false);
  assert.equal(hitLimit("upload", 20, UPLOAD_LIMIT), true);
}

assert.deepEqual(buildMonths(new Date("2026-12-31T21:00:00Z"), 3), ["2026-11", "2026-12", "2027-01"]); // already January in Tbilisi

// Invitation designs: six pictures for every event type on offer, each with its files.
for (const type of EVENT_TYPES) {
  const list = TEMPLATES_BY_TYPE[type];
  assert.ok(new Set(list).size === list.length && list.length >= 6, type);
  if (type !== "engagement") assert.ok(list.length === 6 && list.every(isArt), type);
}
for (const x of ART_TEMPLATES) {
  const { sides, paper } = ART_DESIGNS[x], v = themeStyle(x) as Record<string, string>;
  for (const end of sides ? ["", "-sides"] : [""]) assert.ok(existsSync(`public/designs/${x.slice(4)}${end}.webp`), x);
  // The text lies on the picture: full, at the faintest (75%) and as a label, also in the host's own colours.
  for (const a of [v.color, mix(paper, v.color, 0.75), v["--tpl-accent"], (themeStyle(x, { accent: "#808080" }) as Record<string, string>)["--tpl-accent"]])
    assert.ok(contrast(a, paper) >= 4.5, `${x} ${a} on ${paper} is ${contrast(a, paper).toFixed(2)}`);
  assert.equal((themeStyle(x, { surface: "#ff0000" }) as Record<string, string>)["--card"], v["--card"]);
}
// Text stays readable (WCAG AA, 4.5:1) in every design, whatever colours the host picks.
{
  const levels = ["00", "55", "80", "aa", "ff"];
  const picks = levels.flatMap((r) => levels.flatMap((g) => levels.map((b) => `#${r}${g}${b}`)));
  const check = (style: object, what: string) => {
    const v = style as Record<string, string>;
    const surface = v["--card"] ?? "#faf5ec", ink = v.color;
    const card = mix(surface, v["--tpl-page"], 0.15);
    const pairs: [string, string][] = [
      [v["--tpl-accent"], card], [v["--primary"], card], [v["--primary-foreground"], v["--primary"]],
      [mix(card, ink, 0.7), card], // the faintest text: 70% opacity
      [mix(v["--tpl-page"], ink, 0.8), v["--tpl-page"]],
      ...(v["--card"] ? [[v["--muted-foreground"], v["--muted"]], [v["--destructive"], card], [v["--sage-ink"], v["--sage-soft"]], [v["--terracotta"], v["--terracotta-soft"]]] as [string, string][] : []),
    ];
    for (const [i, [a, b]] of pairs.entries()) assert.ok(contrast(a, b) >= 4.5, `${what} pair ${i}: ${a} on ${b} is ${contrast(a, b).toFixed(2)}`);
  };
  // Envelope: apart from the page, text on it readable.
  for (const type of EVENT_TYPES) for (const x of TEMPLATES) for (const c of [undefined, ...picks]) for (const colors of [{ primary: c }, { primary: c, accent: c, surface: c }]) {
    const v = envelopeStyle(type, x, colors), page = (themeStyle(x, colors) as Record<string, string>)["--tpl-page"];
    const what = `${type} ${x} ${JSON.stringify(colors)}`;
    assert.ok(contrast(v["--env-paper"], page) >= 1.1, `${what} paper`);
    assert.ok(contrast(v["--env-ink"], v["--env-paper"]) >= 4.5, `${what} text`);
  }
  for (const x of TEMPLATES) {
    const own = themeStyle(x) as Record<string, string>;
    check(own, x);
    // A design's own colours are already readable, so they are used exactly as written.
    assert.equal(own["--primary"], TEMPLATE_COLORS[x].primary, x);
    assert.equal(own["--tpl-accent"], TEMPLATE_COLORS[x].accent, x);
    for (const c of picks) {
      check(themeStyle(x, { surface: c }), `${x} surface ${c}`);
      check(themeStyle(x, { primary: c, accent: c }), `${x} primary ${c}`);
      check(themeStyle(x, { primary: c, accent: c, surface: c }), `${x} all ${c}`);
    }
  }
}

console.log("checks ok");
