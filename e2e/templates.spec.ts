import type { Page } from "@playwright/test";
import { NEW_EVENT_TYPES, TEMPLATES_BY_TYPE } from "../src/lib/config";
import { expect, signUp, skipEnvelope, t, test, uid, visitor, watch } from "./helpers";

const save = async (page: Page) => {
  // The "saved" message of an earlier save may still be showing, so wait for this one's answer.
  const done = page.waitForResponse((r) => r.request().method() === "POST");
  await page.getByRole("button", { name: t.common.save, exact: true }).click();
  await (await done).finished();
  await expect(page.getByRole("button", { name: t.common.save, exact: true })).toBeEnabled();
  await expect(page.getByText(t.common.unsaved)).toHaveCount(0);
};

test("engagement is not offered any more", async ({ browser }) => {
  const page = await visitor(browser);
  await page.goto("/");
  await expect(page.locator("#events li")).toHaveCount(5);
  await expect(page.getByText(/engagement/i)).toHaveCount(0);
  await signUp(page, "host");
  await expect(page.locator("#create").getByRole("button", { name: t.eventTypes.wedding })).toBeVisible();
  await expect(page.getByText(/engagement/i)).toHaveCount(0);
});

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const type of NEW_EVENT_TYPES) {
  test(`${type}: every design can be picked, saved and opened on a phone`, async ({ browser }) => {
    const page = await visitor(browser);
    const problems = watch(page);
    await signUp(page, "host");
    const form = page.locator("#create form");
    await form.getByRole("button", { name: t.eventTypes[type] }).click();
    await form.locator("[name=title]").fill(`Evening ${uid()}`);
    await form.locator("[name=hosts]").fill("Nino & Giorgi");
    await form.locator("[name=date]").fill("2030-06-12");
    await form.locator("[name=locationName]").fill("Telavi");
    await form.getByRole("button", { name: t.dash.create }).click();
    await page.waitForURL("**/details?new=1");
    const id = page.url().split("/dashboard/")[1].split("/")[0];

    const guest = await visitor(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const designs = page.getByRole("group", { name: t.event.template }).getByRole("button");
    await expect(designs).toHaveCount(TEMPLATES_BY_TYPE[type].length, { timeout: 30_000 }); // five browsers start at once
    for (const x of TEMPLATES_BY_TYPE[type]) {
      await designs.filter({ hasText: t.event.templates[x] }).click();
      await expect(page.getByTestId("live-preview").locator(`.tpl-${x}`)).toBeVisible();
      await save(page);
      await guest.goto(`/invite/${id}`);
      await expect(guest.locator(`.tpl-${x}`).first()).toBeVisible();
      await expect(guest.locator(`.tpl-${x}`).first()).toHaveCSS("background-image", "none"); // plain around the sheet
      expect(await overflow(guest), x).toBe(0);
    }
    expect(problems).toEqual([]);
  });
}

test("live preview follows typing and colours on both screens; a bad save keeps them", async ({ browser }) => {
  const page = await visitor(browser);
  await signUp(page, "host");
  const form = page.locator("#create form");
  await form.locator("[name=title]").fill("Our wedding");
  await form.locator("[name=date]").fill("2030-06-12");
  await form.getByRole("button", { name: t.dash.create }).click();
  await page.waitForURL("**/details?new=1");
  const id = page.url().split("/dashboard/")[1].split("/")[0];

  const preview = page.getByTestId("live-preview");
  await page.locator("[name=hosts]").fill("Anna & Luka");
  await page.locator("[name=locationName]").fill("Old Mill");
  await page.locator("[name=address]").fill("5 River street");
  await page.locator("[name=message]").fill("Come and dance");
  await page.locator("[name=date]").fill("2031-07-03");
  await page.getByLabel(`${t.event.time}: ${t.event.hour}`).first().selectOption("20");
  for (const text of ["Anna & Luka", "Old Mill", "5 River street", "Come and dance", "Thursday, 3 July 2031", "20:00"]) await expect(preview.getByText(text)).toBeVisible();

  await page.getByRole("button", { name: t.event.previewPhone }).click();
  expect(Math.round((await preview.locator("> div").boundingBox())!.width)).toBe(390);
  await page.getByRole("button", { name: t.event.previewDesktop }).click();
  expect((await preview.locator("> div").boundingBox())!.width).toBeGreaterThan(500);

  await expect(page.getByLabel(t.event.colorNames.surface)).toHaveCount(0); // the design is a picture
  await page.getByLabel(t.event.colorNames.accent).fill("#7a1040");
  await page.getByLabel(t.event.colorNames.primary).fill("#fdf0e0"); // unreadable on that card, so it is darkened
  const theme = preview.locator("[class*=tpl-]").first();
  await expect(theme).toHaveCSS("--tpl-line", "#7a1040");
  // A rejected save keeps every choice.
  await page.locator("[name=giftIban]").fill("not an iban");
  await page.getByRole("button", { name: t.common.save, exact: true }).click();
  await expect(page.getByText(t.event.ibanInvalid)).toBeVisible();
  // So does a lost connection.
  await page.locator("[name=giftIban]").fill("");
  await page.context().setOffline(true);
  await page.getByRole("button", { name: t.common.save, exact: true }).click();
  await expect(page.getByText(t.upload.network)).toBeVisible();
  await page.context().setOffline(false);
  await expect(theme).toHaveCSS("--tpl-line", "#7a1040");
  await save(page);
  await page.reload();
  await expect(page.getByLabel(t.event.colorNames.accent)).toHaveValue("#7a1040");

  // A guest's own link greets them; text that is not a name is ignored.
  await page.getByLabel(t.dash.shareGuest).fill("Mariam");
  const link = await page.getByRole("link", { name: t.dash.openInvite, exact: true }).getAttribute("href");
  const guest = await visitor(browser);
  await guest.goto(link!);
  await skipEnvelope(guest);
  await expect(guest.getByText("Dear Mariam,")).toBeVisible();
  await expect(guest.locator("[class*=tpl-]").first()).toHaveCSS("--tpl-line", "#7a1040");
  await guest.goto(`/invite/${id}?to=${encodeURIComponent("Win at evil.com")}`);
  await skipEnvelope(guest);
  await expect(guest.getByText("Anna & Luka")).toBeVisible();
  await expect(guest.getByText(/Dear|evil/)).toHaveCount(0);

  await page.getByRole("button", { name: t.event.colorsReset }).click();
  await save(page);
  await guest.reload();
  await expect(guest.locator("[class*=tpl-]").first()).not.toHaveCSS("--tpl-line", "#7a1040");
});

test("changed form data cannot store a bad colour or a design not offered", async ({ browser }) => {
  const page = await visitor(browser);
  await signUp(page, "host");
  const form = page.locator("#create form");
  await form.locator("[name=title]").fill("Our wedding");
  await form.locator("[name=date]").fill("2030-06-12");
  await form.getByRole("button", { name: t.dash.create }).click();
  await page.waitForURL("**/details?new=1");
  const set = (name: string, value: string) => page.locator(`input[name=${name}]`).evaluate((el: HTMLInputElement, v) => void (el.value = v), value);
  await set("colors", '{"surface":"red;background:url(//evil.com)"}');
  await page.getByRole("button", { name: t.common.save, exact: true }).click();
  await expect(page.getByText(`${t.event.invalidField} colors`)).toBeVisible();
  await set("colors", "{}");
  await set("template", "kids");
  await page.getByRole("button", { name: t.common.save, exact: true }).click();
  await expect(page.getByText(t.common.saved, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator("input[name=template]")).toHaveValue("art-wedding-1");
});
