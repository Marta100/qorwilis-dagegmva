import { createEvent, expect, hostWithEvent, PASSWORD, png, signIn, signUp, t, test, uid, visitor, watch } from "./helpers";

test("sign-up rejects bad input, keeps what was typed, then works", async ({ browser }) => {
  const page = await visitor(browser);
  const problems = watch(page);
  await page.goto("/register");
  const submit = page.getByRole("button", { name: t.auth.submitRegister });
  await page.locator("#name").fill("   ");
  await page.locator("#email").fill("a@b"); // the browser accepts it, the server must not
  await page.locator("#password").fill(PASSWORD);
  await submit.click();
  await expect(page.getByText(t.auth.nameRequired)).toBeVisible();
  await page.locator("#name").fill("Test User");
  await submit.click();
  await expect(page.getByText(t.auth.invalidEmail)).toBeVisible();
  await expect(page.locator("#name")).toHaveValue("Test User");
  const email = `e2e-audit+${uid()}@example.test`;
  await page.locator("#email").fill(` ${email.toUpperCase()}`);
  await submit.click();
  await page.waitForURL("**/dashboard");
  expect(problems).toEqual([]);

  const again = await visitor(browser);
  await again.goto("/register");
  await again.locator("#name").fill("Someone Else");
  await again.locator("#email").fill(email);
  await again.locator("#password").fill(PASSWORD);
  await again.getByRole("button", { name: t.auth.submitRegister }).click();
  await expect(again.getByText(t.auth.emailTaken)).toBeVisible();
});

test("sign-in, sign-out, wrong password and return address", async ({ browser }) => {
  const page = await visitor(browser);
  const email = await signUp(page, "host");
  await page.getByRole("button", { name: t.nav.account }).click();
  await page.getByRole("menuitem", { name: t.nav.logout }).click();
  await expect(page.getByRole("link", { name: t.nav.login })).toBeVisible();
  expect((await page.context().cookies()).map((c) => c.name)).toEqual(["lang"]); // the session is gone

  await page.goto("/dashboard/favorites");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Ffavorites/);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("wrong-password");
  await page.getByRole("button", { name: t.auth.submitLogin }).click();
  await expect(page.getByText(t.auth.invalid)).toBeVisible();
  await page.locator("#password").fill(PASSWORD);
  await page.getByRole("button", { name: t.auth.submitLogin }).click();
  await page.waitForURL("**/dashboard/favorites");
});

test("the sixth sign-in within a minute is blocked", async ({ browser }) => {
  const page = await visitor(browser);
  await page.goto("/login");
  await page.locator("#email").fill("nobody@example.test");
  await page.locator("#password").fill("wrong-password");
  const button = page.getByRole("button", { name: t.auth.submitLogin });
  for (let i = 0; i < 6; i++) {
    const done = page.waitForResponse((r) => r.request().method() === "POST");
    await button.click();
    await done;
    await expect(button).toBeEnabled();
  }
  await expect(page.getByText(t.auth.tooMany)).toBeVisible();
});

test("roles and other people's events stay closed", async ({ browser }) => {
  const a = await hostWithEvent(browser);
  const b = await visitor(browser);
  for (const path of ["/dashboard", "/admin", "/vendor-panel"]) {
    await b.goto(path);
    await expect(b).toHaveURL(/\/login/);
  }
  for (const kind of ["guests", "photos"]) expect((await b.request.get(`/api/export/${kind}?event=${a.eventId}`)).status()).toBe(401);
  expect((await b.request.post("/api/upload")).status()).toBe(401);

  await signUp(b, "host");
  await createEvent(b);
  await b.goto(`/dashboard/${a.eventId}/details`);
  await expect(b).toHaveURL(/\/dashboard$/);
  for (const kind of ["guests", "photos"]) expect((await b.request.get(`/api/export/${kind}?event=${a.eventId}`)).status()).toBe(404);
  for (const path of ["/admin", "/vendor-panel"]) {
    await b.goto(path);
    await expect(b).toHaveURL("/");
  }
});

test("a lost connection while signing in keeps the form", async ({ browser }) => {
  const page = await visitor(browser);
  await page.goto("/login");
  await page.locator("#email").fill("someone@example.test");
  await page.locator("#password").fill(PASSWORD);
  await page.context().setOffline(true);
  await page.getByRole("button", { name: t.auth.submitLogin }).click();
  await expect(page.getByText(t.upload.network)).toBeVisible();
  await expect(page.locator("#email")).toHaveValue("someone@example.test");
});

test("admin signs in with the configured account only", async ({ browser }) => {
  const page = await visitor(browser);
  await signIn(page, "admin@example.test", "nope");
  await expect(page.getByText(t.auth.invalid)).toBeVisible();
  await signIn(page, "admin@example.test", "e2e-only-admin");
  await page.waitForURL("**/admin");
  // Shows which storage the tests really use.
  await expect(page.getByText(process.env.E2E_MONGODB_URI ? t.admin.storageMongo : t.admin.storageMemory)).toBeVisible();
});

test("the sixth sign-up within a minute is blocked", async ({ browser }) => {
  const page = await visitor(browser);
  await page.goto("/register");
  await page.locator("#name").fill("Test User");
  await page.locator("#email").fill("a@b"); // refused by the server, so no account is made
  await page.locator("#password").fill(PASSWORD);
  const button = page.getByRole("button", { name: t.auth.submitRegister });
  for (let i = 0; i < 6; i++) {
    const done = page.waitForResponse((r) => r.request().method() === "POST");
    await button.click();
    await done;
    await expect(button).toBeEnabled();
  }
  await expect(page.getByText(t.auth.tooMany)).toBeVisible();
});

test("a business account and a forged session stay out of other areas", async ({ browser }) => {
  const page = await visitor(browser);
  await signUp(page, "vendor");
  for (const path of ["/dashboard", "/admin"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/");
  }
  const session = (await page.context().cookies()).find((c) => c.name !== "lang")!;
  const [head, , signature] = session.value.split(".");
  const forged = Buffer.from(JSON.stringify({ userId: "admin", role: "admin", name: "Admin", exp: 4102444800 })).toString("base64url");
  await page.context().addCookies([{ ...session, value: `${head}.${forged}.${signature}` }]);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
});

test("profile photo: upload, replace, remove, for hosts and businesses", async ({ browser }) => {
  for (const role of ["host", "vendor"] as const) {
    const page = await visitor(browser);
    const problems = watch(page);
    await signUp(page, role);
    await page.getByRole("button", { name: t.nav.account }).click();
    await page.getByRole("menuitem", { name: t.nav.photo }).click();
    const dialog = page.getByRole("dialog");
    const shown = dialog.locator("img");
    await dialog.locator("input[type=file]").setInputFiles(png);
    await expect(shown).toBeVisible();
    const first = (await shown.getAttribute("src"))!;
    expect((await page.request.get(first)).status()).toBe(200);

    await dialog.locator("input[type=file]").setInputFiles(png);
    await expect(shown).not.toHaveAttribute("src", first);
    const second = (await shown.getAttribute("src"))!;
    await expect.poll(async () => (await page.request.get(first)).status()).toBe(404);

    await page.reload(); // kept, and shown in the header
    await expect(page.getByRole("button", { name: t.nav.account }).locator("img")).toHaveAttribute("src", second);
    await page.getByRole("button", { name: t.nav.account }).click();
    await page.getByRole("menuitem", { name: t.nav.photo }).click();
    await dialog.getByRole("button", { name: t.nav.photoRemove }).click();
    await expect(shown).toHaveCount(0);
    await expect.poll(async () => (await page.request.get(second)).status()).toBe(404);
    expect(problems).toEqual([]);
  }
  const stranger = await visitor(browser);
  expect((await stranger.request.post("/api/upload/profile", { multipart: { file: png } })).status()).toBe(401);
});
