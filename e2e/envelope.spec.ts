import type { Page } from "@playwright/test";
import ka from "../src/lib/i18n/ka";
import { expect, hostWithEvent, t, test, visitor, watch } from "./helpers";

const seal = (page: Page) => page.getByRole("button", { name: t.invite.envelopeOpen });
const stage = (page: Page) => page.getByRole("region", { name: t.invite.envelope });
const rsvp = (page: Page) => page.getByRole("button", { name: t.rsvp.submit });

test("sealed first; opens by click, Enter and Space; skip and replay", async ({ browser }) => {
  const { eventId } = await hostWithEvent(browser);
  const guest = await visitor(browser);
  const problems = watch(guest);
  await guest.goto(`/invite/${eventId}?to=Mariam`);
  await expect(seal(guest)).toBeFocused();
  await expect(guest.locator("[inert] form").last()).toBeAttached(); // the covered page is out of reach for keyboard and screen readers
  const replay = guest.getByRole("button", { name: t.invite.envelopeReplay });
  for (const open of [() => guest.keyboard.press("Enter"), () => guest.keyboard.press("Space"), () => seal(guest).click()]) {
    await open();
    await expect(stage(guest)).toHaveAttribute("data-phase", "opening");
    // Only cheap properties move, and the whole opening takes about a second.
    const motion = await guest.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName?.startsWith("env-")).map((a) => ({
      name: (a as CSSAnimation).animationName,
      delay: Number(a.effect!.getTiming().delay),
      end: Number(a.effect!.getComputedTiming().endTime),
      props: (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k)).filter((k) => !["offset", "easing", "composite", "computedOffset"].includes(k)),
    })));
    expect(motion).toHaveLength(9);
    expect(motion.flatMap((m) => m.props).filter((p) => p !== "transform" && p !== "opacity")).toEqual([]);
    expect(Math.max(...motion.map((m) => m.end))).toBe(1100);
    // The invitation is there from the moment the flaps part: it moves with them and never fades.
    const sheet = motion.find((m) => m.name === "env-settle")!;
    expect(sheet.delay).toBe(motion.find((m) => m.name === "env-open-top")!.delay);
    expect(sheet.props).not.toContain("opacity");
    await expect(stage(guest)).toHaveCount(0);
    await expect(rsvp(guest)).toBeVisible();
    await expect(guest.locator("[inert]")).toHaveCount(0);
    await replay.click();
    await expect(seal(guest)).toBeFocused();
  }
  await guest.getByRole("button", { name: t.invite.envelopeSkip }).click();
  await expect(stage(guest)).toHaveCount(0);
  await expect(guest.getByText("Dear Mariam,")).toBeVisible();
  expect(problems).toEqual([]);
});

test("reduced motion opens at once", async ({ browser }) => {
  const { eventId } = await hostWithEvent(browser);
  const guest = await visitor(browser, { reducedMotion: "reduce" });
  await guest.goto(`/invite/${eventId}`);
  await seal(guest).click();
  await expect(stage(guest)).toHaveCount(0, { timeout: 300 });
  await expect(rsvp(guest)).toBeVisible();
});

test("the envelope fills every screen and unfolds off all four sides", async ({ browser }) => {
  const { eventId } = await hostWithEvent(browser);
  const guest = await visitor(browser);
  for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1280, 800], [1440, 900], [740, 360]]) {
    await guest.setViewportSize({ width, height });
    await guest.goto(`/invite/${eventId}`);
    await expect(seal(guest)).toBeVisible(); // the page is streamed in hidden first
    const boxes = await guest.evaluate(() => [".env", ".env-label"].map((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
    expect(boxes[0]).toEqual([0, 0, width, height]);
    for (const [l, top, r, b] of boxes) expect(l >= 0 && top >= 0 && r <= width && b <= height, `${width}x${height}: ${[l, top, r, b].map(Math.round)}`).toBe(true);
    await seal(guest).click();
    // Hold the opening where the flaps have finished: each is past its own side of the screen.
    const flaps = await guest.evaluate(() => {
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = 1000; }
      return Object.fromEntries([...document.querySelectorAll<SVGElement>(".env-flap")].map((f) => { const r = f.getBoundingClientRect(); return [f.dataset.side, { l: r.left, t: r.top, r: r.right, b: r.bottom }]; }));
    });
    expect(flaps.top.b <= 0 && flaps.bottom.t >= height && flaps.left.r <= 0 && flaps.right.l >= width, `${width}x${height}: ${JSON.stringify(flaps)}`).toBe(true);
    expect(await guest.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
  // The longer Georgian labels, opened, on the narrowest screen.
  await guest.setViewportSize({ width: 360, height: 640 });
  await guest.context().addCookies([{ name: "lang", value: "ka", url: "http://localhost:3100" }]);
  await guest.goto(`/invite/${eventId}`);
  await guest.getByRole("button", { name: ka.invite.envelopeSkip }).click();
  await expect(guest.getByRole("button", { name: ka.invite.envelopeReplay })).toBeInViewport({ ratio: 1 });
  expect(await guest.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test("editor: the envelope shows only on request and typing never replays it", async ({ browser }) => {
  const { page } = await hostWithEvent(browser);
  const preview = page.getByTestId("live-preview");
  await expect(preview).toBeVisible({ timeout: 30_000 }); // several browsers start at once
  await expect(stage(page)).toHaveCount(0);
  await page.getByRole("button", { name: t.event.previewGuest }).click();
  await expect(preview.locator("[data-phase=sealed]")).toBeVisible();
  await page.locator("[name=hosts]").pressSequentially(" ABC");
  await expect(preview.locator("[data-phase=sealed]")).toBeVisible();
  await seal(page).click();
  await expect(stage(page)).toHaveCount(0);
  await page.locator("[name=hosts]").pressSequentially(" DEF");
  await page.getByLabel(t.event.colorNames.primary).fill("#204060");
  await expect(preview.getByText(await page.locator("[name=hosts]").inputValue())).toBeVisible();
  await expect(stage(page)).toHaveCount(0);
  await preview.getByRole("button", { name: t.invite.envelopeReplay }).click();
  await expect(stage(page)).toBeVisible();
});

test("the host can switch the envelope off", async ({ browser }) => {
  const { page, eventId } = await hostWithEvent(browser);
  const sealed = page.getByRole("switch", { name: t.event.envelope });
  await expect(sealed).toBeChecked({ timeout: 30_000 });
  await sealed.click();
  await expect(page.getByRole("button", { name: t.event.previewGuest })).toHaveCount(0);
  await page.getByRole("button", { name: t.common.save, exact: true }).first().click();
  await expect(page.getByText(t.common.saved).first()).toBeVisible();
  await page.reload();
  await expect(sealed).not.toBeChecked();
  const guest = await visitor(browser);
  await guest.goto(`/invite/${eventId}`);
  await expect(rsvp(guest)).toBeVisible();
  await expect(stage(guest)).toHaveCount(0);
  await expect(guest.getByRole("button", { name: t.invite.envelopeReplay })).toHaveCount(0);
});
