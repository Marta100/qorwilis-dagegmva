import { expect, hostWithEvent, png, signIn, signUp, t, test, uid, visitor, watch } from "./helpers";

test("business profile: submit, approve, find, review, moderate", async ({ browser }) => {
  test.setTimeout(75_000);
  const name = `Studio ${uid()}`;
  const vendor = await visitor(browser);
  const problems = watch(vendor);
  await signUp(vendor, "vendor");
  const field = (label: string) => vendor.getByLabel(label, { exact: true });
  await field(t.vendorPanel.name).fill(name);
  await vendor.getByRole("combobox", { name: t.vendorPanel.category }).selectOption("photo");
  await vendor.getByRole("combobox", { name: t.vendorPanel.city }).selectOption("batumi");
  await field(t.vendorPanel.priceFrom).fill("500");
  await field(t.vendorPanel.capacity).fill("200");
  await field(t.vendorPanel.shortKa).fill("მოკლე აღწერა");
  await field(t.vendorPanel.descKa).fill("სრული აღწერა");
  await field(t.vendorPanel.website).fill("not a site");
  const save = vendor.getByRole("button", { name: t.vendorPanel.submit });
  await save.click();
  await expect(vendor.getByText("This link isn't valid: Website.")).toBeVisible();
  await field(t.vendorPanel.website).fill("example.com");
  await vendor.locator("form input[type=file]").setInputFiles(png);
  const photo = vendor.locator("form img[src^='/files/vendors-']");
  await expect(photo).toBeVisible();
  const photoUrl = (await photo.getAttribute("src"))!;
  await save.click();
  await expect(vendor.getByText(t.vendorPanel.statusPending)).toBeVisible();
  const profile = (await vendor.getByRole("link", { name: t.vendorPanel.view }).getAttribute("href"))!;

  const { page: host, eventId } = await hostWithEvent(browser);
  expect((await host.goto(profile))?.status(), "unapproved profile").toBe(404);
  await vendor.reload();
  await expect(photo, "business photo saved").toHaveAttribute("src", photoUrl);

  const admin = await visitor(browser);
  await signIn(admin, "admin@example.test", "e2e-only-admin");
  await admin.waitForURL("**/admin");
  await admin.goto("/admin/requests");
  await admin.locator("[data-slot=card]", { hasText: name }).getByRole("button", { name: t.admin.approve }).click();
  await expect(admin.getByRole("listitem").filter({ hasText: name }).getByRole("button", { name: t.admin.reject })).toBeVisible();

  for (const [query, found] of [[`q=${name}`, 1], [`q=${name}&city=batumi&category=photo`, 1], [`q=${name}&city=tbilisi`, 0], [`q=${name}&minPrice=600`, 0], [`q=${name}&guests=200`, 1], [`q=${name}&minPrice=abc`, 1], ["q=%5B%28.%2A", 0]] as const) {
    await host.goto(`/vendors?${query}`);
    await expect(host.getByRole("main").getByRole("link", { name: new RegExp(name) }), query).toHaveCount(found);
  }

  const hostProblems = watch(host);
  await host.goto(profile);
  await host.getByRole("button", { name: t.vendor.addToEvent }).click();
  await expect(host.getByRole("button", { name: t.vendor.addedToEvent })).toBeVisible();
  await host.getByRole("button", { name: t.vendor.favorite, exact: true }).click();
  await expect(host.getByRole("button", { name: t.vendor.favorited })).toBeVisible();
  await host.getByRole("button", { name: "4", exact: true }).click();
  await host.locator("[name=text]").fill("Great photos");
  await host.getByRole("button", { name: t.vendor.submitReview }).click();
  await expect(host.getByText("Great photos")).toBeVisible();
  await host.goto("/dashboard/favorites");
  await expect(host.getByRole("main").getByText(name).first()).toBeVisible();
  await host.goto(`/dashboard/${eventId}/services`);
  await expect(host.getByRole("main").getByText(name).first()).toBeVisible();

  await admin.reload();
  await admin.getByRole("listitem").filter({ hasText: "Great photos" }).filter({ hasText: name }).getByRole("button", { name: t.admin.hide }).click();
  await expect(admin.getByRole("listitem").filter({ hasText: "Great photos" }).filter({ hasText: name }).getByText(t.admin.hidden)).toBeVisible();
  await host.goto(profile);
  await expect(host.getByText(t.vendor.noReviews)).toBeVisible();

  // Phone and computer widths of the three pages with no other coverage.
  for (const [p, path] of [[vendor, "/vendor-panel"], [host, profile], [admin, "/admin/requests"], [admin, "/admin"]] as const)
    for (const width of [1440, 1280, 390, 360]) {
      await p.setViewportSize({ width, height: 800 });
      await p.goto(path);
      expect(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBe(0);
    }
  expect([...problems, ...hostProblems]).toEqual([]);
});

test("admin changes an event's plan", async ({ browser }) => {
  const { eventId } = await hostWithEvent(browser);
  const admin = await visitor(browser);
  await signIn(admin, "admin@example.test", "e2e-only-admin");
  await admin.waitForURL("**/admin");
  await admin.goto("/admin/requests");
  const row = admin.getByRole("row").filter({ hasText: `GV-${eventId.slice(-6).toUpperCase()}` });
  await row.getByRole("combobox").selectOption("p250");
  await row.getByRole("button", { name: t.admin.activate }).click();
  await expect.poll(async () => { await admin.reload(); return row.getByRole("combobox").inputValue(); }).toBe("p250");
});
