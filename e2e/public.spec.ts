import { expect, t, test, visitor, watch } from "./helpers";

const PAGES = ["/", "/login", "/register", "/vendors", "/pricing"];

for (const [width, height] of [[1440, 900], [1280, 800], [390, 844], [360, 740]]) {
  test(`public pages at ${width}px: no errors, no sideways scroll, photos load`, async ({ browser }) => {
    for (const lang of ["ka", "en"]) {
      const page = await visitor(browser, { viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
      await page.context().addCookies([{ name: "lang", value: lang, url: "http://localhost:3100" }]);
      const problems = watch(page);
      for (const path of PAGES) {
        await page.goto(path);
        const images = page.locator("img:visible");
        for (let i = 0; i < (await images.count()); i++) {
          await images.nth(i).scrollIntoViewIfNeeded();
          await expect.poll(() => images.nth(i).evaluate((el: HTMLImageElement) => el.naturalWidth), { message: `${path} image ${i}` }).toBeGreaterThan(0);
        }
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, `${lang} ${path} sideways scroll`).toBe(0);
      }
      expect(problems).toEqual([]);
      await page.context().close();
    }
  });
}

test("every internal link on the public pages opens", async ({ browser }) => {
  const page = await visitor(browser);
  const seen = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    const hrefs = await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
    for (const h of hrefs) if (!h.startsWith("/api/")) seen.add(h);
    // In-page links must have a target.
    for (const h of await page.locator("a[href^='#']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) await expect(page.locator(h), `${path} ${h}`).toHaveCount(1);
  }
  expect(seen.size).toBeGreaterThan(5);
  for (const h of seen) expect((await page.request.get(h)).status(), h).toBe(200);
});

test("unknown addresses show the site's own 404 page", async ({ browser }) => {
  const page = await visitor(browser);
  for (const path of ["/no-such-page", "/vendors/000000000000000000000000", "/vendors/bad-id", "/summary/unknown-token-1"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: t.common.notFoundTitle }), path).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: t.nav.home }), path).toBeVisible();
  }
  await page.goto("/invite/000000000000000000000000");
  await expect(page.getByText(t.invite.notFound)).toBeVisible();
});

test("header menus, business dialog and phone menu", async ({ browser }) => {
  const page = await visitor(browser);
  const problems = watch(page);
  await page.goto("/pricing");
  await expect(page).toHaveTitle(new RegExp(t.nav.pricing));
  await page.goto("/");
  await expect(page).toHaveTitle(new RegExp(t.meta.title));
  await page.getByRole("button", { name: t.nav.services }).click();
  await page.getByRole("menuitem", { name: t.nav.business }).click();
  await expect(page.getByRole("dialog")).toContainText(t.business.freeTitle);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const phone = await visitor(browser, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await phone.goto("/");
  await phone.getByRole("button", { name: t.nav.menu }).click();
  await phone.getByRole("dialog").getByRole("link", { name: t.nav.pricing }).click();
  await phone.waitForURL("**/pricing");
  await expect(phone.getByRole("dialog")).toHaveCount(0);
  await phone.getByRole("button", { name: t.nav.menu }).click();
  await phone.getByRole("dialog").getByRole("button", { name: "ka", exact: true }).click();
  await expect(phone.locator("html")).toHaveAttribute("lang", "ka");
  expect(problems).toEqual([]);
});

test("the 'how it works' link lands below the sticky header", async ({ browser }) => {
  const page = await visitor(browser);
  await page.goto("/");
  await page.getByRole("main").locator("a[href='#how']").click();
  const heading = page.locator("#how h2");
  await expect(heading).toBeInViewport();
  const header = await page.locator("header").first().boundingBox();
  await expect.poll(async () => (await heading.boundingBox())!.y).toBeGreaterThan(header!.height);
});
