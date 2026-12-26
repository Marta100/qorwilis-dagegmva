import { expect, test as base, type Browser, type Page } from "@playwright/test";
import en from "../src/lib/i18n/en";

export const t = en;
export const PASSWORD = "e2e-only-password";
export const uid = () => Math.random().toString(36).slice(2, 10);
/** A fresh address per visitor, so the sign-in rate limit never mixes tests. */
export const ip = () => `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 250)).join(".")}`;

/** Console errors, uncaught exceptions and failed requests. `allow` lists what a test provokes on purpose. */
export function watch(page: Page, allow: RegExp[] = []) {
  const problems: string[] = [];
  const add = (s: string) => allow.some((r) => r.test(s)) || problems.push(s);
  page.on("console", (m) => m.type() === "error" && add(`console: ${m.text()} ${m.location().url}`));
  page.on("pageerror", (e) => add(`exception: ${e.message}`));
  page.on("response", (r) => r.status() >= 400 && add(`${r.status()} ${r.url()}`));
  return problems;
}

/** A separate visitor (own cookies, storage and address) using the English site. */
export async function visitor(browser: Browser, options: Parameters<Browser["newContext"]>[0] = {}) {
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": ip() }, ...options });
  await context.addCookies([{ name: "lang", value: "en", url: "http://localhost:3100" }]);
  return context.newPage();
}

export async function signUp(page: Page, role: "host" | "vendor", email = `e2e-audit+${uid()}@example.test`) {
  await page.goto("/register");
  if (role === "vendor") await page.getByRole("radio", { name: t.auth.roleVendor }).click();
  await page.locator("#name").fill("Test User");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(PASSWORD);
  await page.getByRole("button", { name: t.auth.submitRegister }).click();
  await page.waitForURL(role === "host" ? "**/dashboard" : "**/vendor-panel");
  return email;
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: t.auth.submitLogin }).click();
}

export async function createEvent(page: Page, title = `Event ${uid()}`) {
  await page.goto("/dashboard");
  const form = page.locator("#create form");
  await form.locator("[name=title]").fill(title);
  await form.locator("[name=hosts]").fill("Nino & Giorgi");
  await form.locator("[name=date]").fill("2030-06-12");
  await form.locator("[name=locationName]").fill("Telavi");
  await form.getByRole("button", { name: t.dash.create }).click();
  await page.waitForURL("**/details?new=1");
  return page.url().split("/dashboard/")[1].split("/")[0];
}

/** Signs up a host in a separate browser context and creates one event. */
export async function hostWithEvent(browser: Browser) {
  const page = await visitor(browser);
  const email = await signUp(page, "host");
  return { page, email, eventId: await createEvent(page) };
}

/** Past the sealed envelope, straight to the invitation. */
export const skipEnvelope = (page: Page) => page.getByRole("button", { name: t.invite.envelopeSkip }).click();

export const png = {
  name: "photo.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"),
};

export const test = base;
export { expect };
