// Run: npx tsx scripts/checks.ts — pins hand-built Georgian dates and the guest-name rules.
import assert from "node:assert";
import { formatEventDate } from "../src/lib/event-utils";
import { validateFullName, validateMemberName } from "../src/lib/validation";

assert.deepStrictEqual(formatEventDate("2027-06-12T11:00:00.000Z", "ka"), { date: "შაბათი, 12 ივნისი, 2027", time: "15:00" });
// 22:30 UTC is already the next day in Tbilisi.
assert.deepStrictEqual(formatEventDate("2026-12-31T22:30:00.000Z", "ka"), { date: "პარასკევი, 1 იანვარი, 2027", time: "02:30" });
assert.strictEqual(formatEventDate("2027-06-12T11:00:00.000Z", "en").date, "Saturday, 12 June 2027");

assert.equal(validateFullName("გ. ბერიძე"), null); // initial with a dot
assert.equal(validateMemberName("ბებო"), null); // one-word member name
assert.equal(validateMemberName("ლუკა (5)"), null); // age note
assert.equal(validateFullName("ნინო"), "twoWords");
assert.equal(validateFullName("asdf qwer"), "gibberish"); // soft: the guest can confirm it
console.log("checks ok");
