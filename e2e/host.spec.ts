import { createEvent, expect, hostWithEvent, png, signUp, skipEnvelope, t, test, visitor, watch } from "./helpers";
import { readFile } from "node:fs/promises";
import JSZip from "jszip"; // comes with exceljs
import { PHOTO_DAYS } from "../src/lib/config";
import { fmt } from "../src/lib/i18n";

test("invitation: edit, guest replies, host sees and exports the answer", async ({ browser }) => {
  const { page, eventId } = await hostWithEvent(browser);
  const problems = watch(page);
  const iban = page.locator("[name=giftIban]");
  await page.locator("[name=address]").fill("Test street 1");
  await iban.fill("not an iban");
  const save = page.getByRole("button", { name: t.common.save, exact: true });
  await save.click();
  await expect(page.getByText(t.event.ibanInvalid)).toBeVisible();
  await expect(page.locator("[name=address]")).toHaveValue("Test street 1");
  await iban.fill("GE29 TB00 0000 0000 0000 01");
  await save.click();
  await expect(page.getByText(t.common.saved, { exact: true })).toBeVisible();

  const guest = await visitor(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const guestProblems = watch(guest);
  await guest.goto(`/invite/${eventId}`);
  await skipEnvelope(guest);
  await expect(guest.getByText("Test street 1")).toBeVisible();
  const send = guest.getByRole("button", { name: t.rsvp.submit });
  await send.click();
  await expect(guest.getByText(t.rsvp.errors.required).first()).toBeVisible();
  await guest.locator("#rsvp-name").fill("Mariam Kapanadze");
  await guest.getByRole("radio", { name: t.rsvp.yes }).click();
  await guest.getByRole("button", { name: t.rsvp.addMember }).click();
  await guest.getByLabel("Guest 1", { exact: true }).fill("Luka");
  await send.click();
  await expect(guest.getByText(t.rsvp.thanksYes)).toBeVisible();
  // The same device changes its answer instead of adding a second one.
  await guest.reload();
  await skipEnvelope(guest);
  await guest.getByRole("button", { name: t.rsvp.change }).click();
  await guest.locator("#rsvp-note").fill("See you");
  await guest.getByRole("button", { name: t.rsvp.update }).click();
  await expect(guest.getByText(t.rsvp.thanksYes)).toBeVisible();

  await page.goto(`/dashboard/${eventId}`);
  await expect(page.getByRole("row", { name: /Mariam Kapanadze/ })).toHaveCount(1);
  await expect(page.getByRole("row", { name: /Luka/ })).toHaveCount(1);
  const xlsx = await page.request.get(`/api/export/guests?event=${eventId}`);
  expect(xlsx.status()).toBe(200);
  expect((await xlsx.body()).subarray(0, 2).toString()).toBe("PK");
  expect([...problems, ...guestProblems]).toEqual([]);
});

test("a lost connection never loses the guest's answer", async ({ browser }) => {
  const { eventId } = await hostWithEvent(browser);
  const guest = await visitor(browser);
  await guest.goto(`/invite/${eventId}`);
  await skipEnvelope(guest);
  await guest.locator("#rsvp-name").fill("Mariam Kapanadze");
  await guest.getByRole("radio", { name: t.rsvp.yes }).click();
  await guest.context().setOffline(true);
  await guest.getByRole("button", { name: t.rsvp.submit }).click();
  await expect(guest.getByText(t.upload.network)).toBeVisible();
  await expect(guest.locator("#rsvp-name")).toHaveValue("Mariam Kapanadze");
  await guest.context().setOffline(false);
  await guest.getByRole("button", { name: t.rsvp.submit }).click();
  await expect(guest.getByText(t.rsvp.thanksYes)).toBeVisible();
});

test("adding a guest: a rejected name keeps the other fields", async ({ browser }) => {
  const { page, eventId } = await hostWithEvent(browser);
  await page.goto(`/dashboard/${eventId}`);
  await page.getByRole("button", { name: t.guests.addTitle }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("[name=name]").fill("Nino 123");
  await dialog.locator("[name=note]").fill("Vegetarian");
  await dialog.getByRole("button", { name: t.guests.addButton }).click();
  await expect(dialog.getByText(t.rsvp.errors.letters)).toBeVisible();
  await expect(dialog.locator("[name=note]")).toHaveValue("Vegetarian");
  await dialog.locator("[name=name]").fill("Nino Beridze");
  await dialog.getByRole("button", { name: t.guests.addButton }).click();
  await expect(page.getByText(t.guests.added)).toBeVisible();
  await expect(dialog.locator("[name=name]")).toHaveValue("");
  await page.keyboard.press("Escape");
  const row = page.getByRole("row", { name: /Nino Beridze/ });
  await row.getByRole("combobox").selectOption("no");
  await expect(page.getByText(t.guests.statusChanged)).toBeVisible();
  await page.reload();
  await expect(row.getByRole("combobox")).toHaveValue("no");
});

test("package, budget, checklist, plan request and summary", async ({ browser }) => {
  const { page, eventId } = await hostWithEvent(browser);
  const problems = watch(page);
  await page.goto(`/dashboard/${eventId}/package`);
  await page.getByLabel(t.pkg.perGuestPrice).fill("50");
  await page.getByRole("button", { name: t.common.save, exact: true }).click();
  await expect(page.getByText(t.pkg.saved)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(t.pkg.perGuestPrice)).toHaveValue("50");

  await page.goto(`/dashboard/${eventId}/budget`);
  await page.getByLabel(t.budget.item).fill("Fireworks");
  await page.getByRole("spinbutton", { name: t.budget.planned, exact: true }).fill("300");
  await page.getByRole("button", { name: t.common.add }).click();
  await expect(page.getByLabel(`${t.budget.planned}: Fireworks`)).toHaveValue("300");
  await page.getByLabel(`${t.budget.spent}: Fireworks`).fill("120");
  await page.getByLabel(`${t.budget.spent}: Fireworks`).blur();
  await expect(page.getByText("120 ₾")).toBeVisible();

  await page.goto(`/dashboard/${eventId}/checklist`);
  await page.getByLabel(t.checklist.addPlaceholder).fill("Buy candles");
  await page.getByRole("button", { name: t.common.add }).click();
  const task = page.getByRole("checkbox", { name: "Buy candles" });
  await task.click();
  await expect(task).toBeChecked();

  await page.goto(`/dashboard/${eventId}/plan`);
  await page.getByRole("button", { name: t.plan.request }).first().click();
  await expect(page.getByText(t.plan.payTo)).toBeVisible();

  await page.goto(`/dashboard/${eventId}/summary`);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: t.summary.shareLink }).click();
  await expect(page.getByText(t.common.copied)).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const manager = await visitor(browser);
  await manager.goto(new URL(link).pathname);
  await expect(manager.getByText("Telavi").first()).toBeVisible();
  expect(problems).toEqual([]);
});

test("album photos: upload, delete one, and none survive the event", async ({ browser }) => {
  const { page, eventId } = await hostWithEvent(browser);
  const guest = await visitor(browser);
  const post = (file: typeof png) => guest.request.post(`/api/album/${eventId}`, { multipart: { file } });
  expect((await post({ ...png, name: "x.svg", mimeType: "image/svg+xml" })).status()).toBe(400);
  const refused = async (buffer: typeof png.buffer) => { const r = await post({ ...png, buffer }); return [r.status(), (await r.json()).error]; };
  expect(await refused(Buffer.from("<script>alert(1)</script>"))).toEqual([400, "type"]);
  expect(await refused(Buffer.alloc(2 * 1024 * 1024 + 1))).toEqual([400, "size"]);
  const [first, second] = [((await (await post(png)).json()) as { url: string }).url, ((await (await post(png)).json()) as { url: string }).url];
  const stored = await guest.request.get(first);
  expect([stored.status(), stored.headers()["content-type"], stored.headers()["x-content-type-options"]]).toEqual([200, "image/webp", "nosniff"]);

  await page.goto(`/dashboard/${eventId}/album`);
  await expect(page.locator("figure")).toHaveCount(2);
  await page.locator("figure", { has: page.locator(`img[src="${first}"]`) }).getByRole("button").click();
  await expect(page.locator("figure")).toHaveCount(1);
  await expect.poll(async () => (await guest.request.get(first)).status(), { timeout: 12_000 }).toBe(404);

  await page.goto(`/dashboard/${eventId}/details`);
  await page.getByRole("button", { name: t.event.deleteEvent }).click();
  await page.getByRole("dialog").getByRole("button", { name: t.event.deleteEvent }).click();
  await page.waitForURL("**/dashboard");
  await guest.goto(`/invite/${eventId}`);
  await expect(guest.getByText(t.invite.notFound)).toBeVisible();
  await expect.poll(async () => (await guest.request.get(second)).status(), { message: "photo file of a deleted event" }).toBe(404);
});

test("the host downloads the cover and every album photo in one file", async ({ browser }) => {
  const { page, eventId } = await hostWithEvent(browser);
  const all = page.getByRole("link", { name: t.album.downloadAll });
  await page.goto(`/dashboard/${eventId}/album`);
  await expect(page.getByText(t.album.empty)).toBeVisible();
  await expect(all).toHaveCount(0);
  const urls: string[] = [];
  for (const name of ["ნინო ../მ.", ""]) urls.push(((await (await page.request.post(`/api/album/${eventId}`, { multipart: { file: png, name } })).json()) as { url: string }).url);
  await page.goto(`/dashboard/${eventId}/details`);
  await page.locator("input[type=file]").first().setInputFiles(png);
  await expect(page.locator("[name=coverUrl]")).toHaveValue(/^\/files\//);
  urls.unshift(await page.locator("[name=coverUrl]").inputValue());
  await page.getByRole("button", { name: t.common.save, exact: true }).click();
  await expect(page.getByText(t.common.saved, { exact: true }).first()).toBeVisible();

  await page.goto(`/dashboard/${eventId}/album`);
  const [download] = await Promise.all([page.waitForEvent("download"), all.click()]);
  expect(download.suggestedFilename()).toBe(`photos-${eventId.slice(-6)}.zip`);
  const file = await JSZip.loadAsync(await readFile(await download.path()), { checkCRC32: true });
  expect(Object.keys(file.files)).toEqual(["cover.webp", "0001-ნინო-მ.webp", "0002.webp"]);
  for (const [i, f] of Object.values(file.files).entries()) expect((await f.async("nodebuffer")).equals(await (await page.request.get(urls[i])).body()), f.name).toBe(true);
});

test("photos of a past event are deleted by the daily cleanup, and uploads say so", async ({ browser }) => {
  const notice = fmt(t.upload.expiry, { n: PHOTO_DAYS });
  const [{ page, eventId }, other] = await Promise.all([hostWithEvent(browser), hostWithEvent(browser)]);
  const add = async (id: string) => ((await (await page.request.post(`/api/album/${id}`, { multipart: { file: png } })).json()) as { url: string }).url;
  const [gone, kept] = [await add(eventId), await add(other.eventId)];
  await expect(page.getByText(notice)).toBeVisible();
  await page.locator("[name=date]").fill("2020-01-01");
  await page.getByRole("button", { name: t.common.save, exact: true }).click();
  await expect(page.getByText(t.common.saved, { exact: true }).first()).toBeVisible();

  const status = async (url: string) => (await page.request.get(url)).status();
  const run = (secret?: string) => page.request.get("/api/cron/photos", { headers: secret ? { authorization: `Bearer ${secret}` } : {} });
  expect([(await run()).status(), (await run("wrong")).status(), await status(gone)]).toEqual([401, 401, 200]);
  expect((await run("e2e-only-cron-secret")).status()).toBe(200);
  expect([await status(gone), await status(kept)]).toEqual([404, 200]);
  for (const path of [`/dashboard/${eventId}/album`, `/invite/${eventId}/album`]) {
    await page.goto(path);
    await expect(page.getByText(notice)).toBeVisible();
    await expect(page.locator(`img[src="${gone}"]`)).toHaveCount(0);
  }
});

for (const [width, height] of [[1440, 900], [1280, 800], [390, 844], [360, 740]]) {
  test(`every event tab fits at ${width}px`, async ({ browser }) => {
    const { page, eventId } = await hostWithEvent(browser);
    const problems = watch(page);
    await page.setViewportSize({ width, height });
    for (const path of ["/dashboard", "/dashboard/favorites", ...["", "/details", "/package", "/summary", "/services", "/budget", "/checklist", "/album", "/reminders", "/plan"].map((x) => `/dashboard/${eventId}${x}`), `/invite/${eventId}`, `/invite/${eventId}/album`]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
    }
    expect(problems).toEqual([]);
  });
}

test("dates are typed day first, whatever the browser's language", async ({ browser }) => {
  const page = await visitor(browser, { locale: "en-US" });
  await signUp(page, "host");
  const eventId = await createEvent(page);
  const date = page.getByRole("textbox", { name: t.event.date, exact: true });
  const save = page.getByRole("button", { name: t.common.save, exact: true });
  await expect(date).toHaveValue("12.06.2030");
  // The calendar button opens the browser's own calendar; a day picked there arrives through the hidden field.
  await page.getByRole("button", { name: `${t.dateField.open}: ${t.event.date}`, exact: true }).click();
  await page.keyboard.press("Escape");
  await date.fill("13/25/2027");
  await date.blur();
  await expect(page.getByText(t.dateField.invalid)).toBeVisible();
  await save.click();
  await expect(date).toBeFocused(); // not sent
  await date.fill("10/01/2027");
  await date.blur();
  await expect(date).toHaveValue("10.01.2027");
  await expect(page.getByText("Sunday, 10 January 2027").first()).toBeVisible();
  await save.click();
  await expect(page.getByText(t.common.saved, { exact: true }).first()).toBeVisible();
  await page.goto(`/invite/${eventId}?preview=1`);
  await expect(page.getByText("Sunday, 10 January 2027").first()).toBeVisible();
});

test("an impossible time is rejected instead of crashing", async ({ browser }) => {
  const { page } = await hostWithEvent(browser);
  // The page only offers real hours, so post a bad one the way an altered page would.
  await page.locator("select[aria-label$=Hour]").first().evaluate((el: HTMLSelectElement) => {
    const hidden = el.closest("form")!.querySelector<HTMLInputElement>("input[name=time]")!;
    hidden.value = "99:99";
  });
  await page.getByRole("button", { name: t.common.save, exact: true }).click();
  await expect(page.getByText(`${t.event.invalidField} time`)).toBeVisible();
});

test("the invitation opens when the browser blocks storage", async ({ browser }) => {
  const { eventId } = await hostWithEvent(browser);
  const guest = await visitor(browser);
  await guest.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }));
  await guest.goto(`/invite/${eventId}`);
  await skipEnvelope(guest);
  await guest.locator("#rsvp-name").fill("Mariam Kapanadze");
  await guest.getByRole("radio", { name: t.rsvp.no }).click();
  await guest.getByRole("button", { name: t.rsvp.submit }).click();
  await expect(guest.getByText(t.rsvp.thanksNo)).toBeVisible();
});

test("the invitation video is a YouTube link, nothing else", async ({ browser }) => {
  const { page, eventId } = await hostWithEvent(browser);
  const link = page.locator("[name=videoUrl]");
  await expect(page.getByText(t.event.videoHint)).toBeVisible();
  const save = page.getByRole("button", { name: t.common.save, exact: true });
  for (const bad of ["https://vimeo.com/123456789", "/files/video-old.mp4"]) {
    await link.fill(bad);
    await save.click();
    await expect(page.getByText(t.event.videoInvalid).first()).toBeVisible();
    await expect(link).toHaveValue(bad);
  }
  await link.fill("https://www.youtube.com/watch?app=desktop&v=aqz-KE-bpKQ");
  await save.click();
  await expect(page.getByText(t.common.saved, { exact: true }).first()).toBeVisible();
  const guest = await visitor(browser);
  await guest.route(/youtube-nocookie/, (r) => r.fulfill({ contentType: "text/html", body: "" }));
  await guest.goto(`/invite/${eventId}?preview=1`);
  await expect(guest.locator("iframe")).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ");
  expect((await page.request.get("/api/upload/video")).status()).toBe(404);
});

test("an account that uploads too fast is stopped for a minute", async ({ browser }) => {
  const { page } = await hostWithEvent(browser);
  const send = async () => (await page.request.post("/api/upload", { multipart: { file: { ...png, buffer: Buffer.from("no") } } })).status();
  for (let i = 0; i < 20; i++) expect(await send()).toBe(400);
  expect(await send()).toBe(429);
  expect((await page.request.post("/api/upload/profile", { multipart: { file: png } })).status()).toBe(429);
});

test("a replaced cover is deleted, unless another event still shows it", async ({ browser }) => {
  const [a, b] = await Promise.all([hostWithEvent(browser), hostWithEvent(browser)]);
  const upload = async () => ((await (await a.page.request.post("/api/upload", { multipart: { file: png } })).json()) as { url: string }).url;
  const setCover = async (page: typeof a.page, url: string) => {
    // Drawn only once React runs.
    await expect(page.getByTestId("live-preview").locator("[class*=tpl-]").first()).toBeVisible({ timeout: 30_000 });
    const done = page.waitForResponse((r) => r.request().method() === "POST");
    // Set and submitted in one step: any redraw in between puts the old cover back into the field.
    await page.locator("input[name=coverUrl]").evaluate((el: HTMLInputElement, v) => { el.value = v; el.form!.requestSubmit(); }, url);
    await done;
    await expect(page.getByText(t.common.saved, { exact: true }).first()).toBeVisible();
    await page.reload();
    await expect(page.locator("input[name=coverUrl]")).toHaveValue(url);
  };
  const status = async (url: string) => (await a.page.request.get(url)).status();
  const [first, second] = [await upload(), await upload()];
  await setCover(a.page, first);
  await setCover(b.page, first);
  await setCover(b.page, ""); // someone else's cover: must survive
  await a.page.waitForTimeout(500);
  expect(await status(first)).toBe(200);
  await setCover(a.page, second);
  await expect.poll(() => status(first)).toBe(404);
  expect(await status(second)).toBe(200);
  await setCover(a.page, "");
  await expect.poll(() => status(second)).toBe(404);
});

test("the invitation photo is picked, saved and shown to guests", async ({ browser }) => {
  const { page, eventId } = await hostWithEvent(browser);
  await expect(page.getByTestId("live-preview").locator("[class*=tpl-]").first()).toBeVisible({ timeout: 30_000 });
  const cover = page.locator("input[name=coverUrl]");
  await page.locator("form", { has: cover }).locator("input[type=file][accept^='image/']").setInputFiles(png);
  await expect(cover).toHaveValue(/^\/files\/events-/);
  const url = await cover.inputValue();
  await page.locator("form", { has: cover }).getByRole("button", { name: t.common.save, exact: true }).first().click();
  await expect(page.getByText(t.common.saved, { exact: true }).first()).toBeVisible();
  const guest = await visitor(browser);
  await guest.goto(`/invite/${eventId}`);
  await expect(guest.locator(`img[src="${url}"]`).first()).toBeAttached();
});

test("album uploads are limited per visitor", async ({ browser }) => {
  const { eventId } = await hostWithEvent(browser);
  const guest = await visitor(browser);
  const send = () => guest.request.post(`/api/album/${eventId}`, { multipart: { name: "no file" } }); // counted, stores nothing
  const first = await Promise.all(Array.from({ length: 100 }, send));
  expect(first.every((r) => r.status() === 400)).toBe(true);
  const blocked = await send();
  expect(blocked.status()).toBe(429);
  expect(blocked.headers()["retry-after"]).toBe("60");
  await guest.goto(`/invite/${eventId}/album`);
  await guest.locator("input[type=file]").setInputFiles(png);
  await expect(guest.getByText(t.upload.errors.tooMany)).toBeVisible();
  expect((await (await visitor(browser)).request.post(`/api/album/${eventId}`, { multipart: { name: "no file" } })).status()).toBe(400);
});

test("the guest count names the plan it needs, and its price", async ({ browser }) => {
  const { page, eventId } = await hostWithEvent(browser);
  await page.goto(`/dashboard/${eventId}`);
  const count = page.locator("#expected-guests");
  const answer = page.locator("form", { has: count }).locator("[aria-live]");
  for (const [n, plan, price] of [[30, "free", null], [31, "p100", 49], [100, "p100", 49], [101, "p250", 89], [150, "p250", 89], [250, "p250", 89], [251, "unlimited", 129]] as const) {
    await count.fill(String(n));
    await expect(answer).toContainText(t.guests.planFits.replace("{plan}", t.pricing[plan]));
    await expect(answer.getByText("₾")).toHaveCount(price ? 1 : 0);
    if (price) await expect(answer).toContainText(`${price} ₾`);
    await expect(answer.getByRole("link", { name: t.common.upgrade })).toHaveCount(price ? 1 : 0);
  }
});
