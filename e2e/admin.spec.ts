import type { Browser, Page } from "@playwright/test";
import { expect, hostWithEvent, PASSWORD, png, signIn, signUp, skipEnvelope, t, test, uid, visitor, watch } from "./helpers";

const a = t.admin;
type Name = Exclude<keyof typeof a.collections, "files">;
type Values = Record<string, string>;
const NAMES = ["users", "events", "rsvps", "photos", "vendors", "categories", "reviews"] as const satisfies readonly Name[];
const RECORD = (name: Name) => new RegExp(`/admin/${name}/[0-9a-f]{24}$`);
// Each test makes its own records through real forms, which takes a while on a busy computer.
test.describe.configure({ timeout: 180_000 });
const SECRETS = /passwordHash|googleId|summaryToken|deviceId|\$2[aby]\$/;

async function admin(browser: Browser) {
  const page = await visitor(browser);
  await signIn(page, "admin@example.test", "e2e-only-admin");
  await page.waitForURL("**/admin");
  return page;
}

const field = (page: Page, key: string) => page.getByRole("main").locator(`form [name="${key}"]`);
/** The part of a form with one list of rows, or one photo. */
const block = (page: Page, key: string) => page.locator("[data-slot=field]").filter({ has: page.locator(`input[name="${key}"]`) });

async function fill(page: Page, values: Values) {
  for (const [key, value] of Object.entries(values)) {
    const el = field(page, key);
    if (await el.evaluate((e) => e.tagName === "SELECT")) await el.selectOption(value);
    else await el.fill(value);
  }
}

const save = (page: Page) => page.getByRole("button", { name: t.common.save, exact: true }).click();
/** Saves and returns the id of the record whose page opens. */
async function saved(page: Page, name: Name) {
  await save(page);
  await page.waitForURL(RECORD(name));
  return page.url().split("/").pop()!;
}

async function create(page: Page, name: Name, values: Values) {
  await page.goto(`/admin/${name}/new`);
  if (name === "photos") await upload(page, "url");
  await fill(page, values);
  return saved(page, name);
}

async function upload(page: Page, key: string) {
  await block(page, key).locator("input[type=file]").setInputFiles(png);
  await expect(block(page, key).locator("img")).toBeVisible();
}

/** Opens the delete question from the button on screen, then confirms it. */
async function remove(page: Page, title: string, note?: string) {
  await page.getByRole("button", { name: `${t.common.delete}: ${title}`, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(title);
  await expect(dialog).toContainText(a.deleteForever);
  if (note) await expect(dialog).toContainText(note);
  await dialog.getByRole("button", { name: t.common.delete, exact: true }).click();
}

const found = (page: Page, n: number) => expect(page.getByText(`${n} found`, { exact: true })).toBeVisible();
const status = async (page: Page, path: string) => (await page.request.get(path)).status();

const newUser = (page: Page, role: string, name = `User ${uid()}`) => create(page, "users", { name, email: `${uid()}@example.test`, role, password: PASSWORD });
const newEvent = async (page: Page, title = `Party ${uid()}`) =>
  create(page, "events", { title, owner: await newUser(page, "host"), type: "wedding", date: "2031-05-06T18:00" });
const newVendor = (page: Page, name = `Studio ${uid()}`, category = "photo") =>
  create(page, "vendors", { name, category, city: "batumi", "short.ka": "მოკლე", "description.ka": "სრული" });

/** One record of each collection. `filters` find it, `miss` changes one of them so that nothing is found. */
const CASES: Record<Name, (page: Page) => Promise<{ values: Values; title: string; filters: Values; miss: Values; edit: Values; edited: string }>> = {
  users: async () => {
    const name = `Nana ${uid()}`, email = `${uid()}@example.test`;
    return { values: { name, email, role: "vendor", password: PASSWORD }, title: name, filters: { name: name.toUpperCase(), email, role: "vendor" }, miss: { role: "host" }, edit: { name: `${name} II` }, edited: `${name} II` };
  },
  events: async (page) => {
    const title = `Gala ${uid()}`, owner = await newUser(page, "host");
    return {
      values: { title, owner, type: "corporate", date: "2031-05-06T00:30", locationName: "Telavi" }, title,
      filters: { title, owner, type: "corporate", plan: "free", locationName: "telavi", dateFrom: "2031-05-06", dateTo: "2031-05-06" }, miss: { type: "wedding" },
      edit: { title: `${title} II`, plan: "p250" }, edited: `${title} II`,
    };
  },
  rsvps: async (page) => {
    const name = `Guest ${uid()}`, event = await newEvent(page);
    return { values: { name, event, status: "pending", ageGroup: "child4_10", note: "Window seat" }, title: name, filters: { name, event, status: "pending", ageGroup: "child4_10", source: "host" }, miss: { status: "no" }, edit: { name: `${name} II`, status: "yes" }, edited: `${name} II` };
  },
  photos: async (page) => {
    const uploaderName = `Aunt ${uid()}`, event = await newEvent(page);
    return { values: { event, uploaderName }, title: uploaderName, filters: { event, uploaderName }, miss: { uploaderName: `${uploaderName}x` }, edit: { uploaderName: `${uploaderName} II` }, edited: `${uploaderName} II` };
  },
  vendors: async () => {
    const name = `Studio ${uid()}`;
    return {
      values: { name, category: "photo", city: "batumi", "short.ka": "მოკლე აღწერა", "description.ka": "სრული აღწერა", priceFrom: "500", website: "example.com" }, title: name,
      filters: { name, category: "photo", city: "batumi", status: "approved", featured: "no" }, miss: { featured: "yes" }, edit: { name: `${name} II`, city: "tbilisi" }, edited: `${name} II`,
    };
  },
  categories: async () => {
    const id = uid(), name = `კატეგორია ${id}`;
    return { values: { "name.ka": name, "name.en": `Category ${id}`, slug: `cat-${id}`, icon: "🎈", order: "900" }, title: name, filters: { "name.ka": name, "name.en": id, slug: id }, miss: { slug: `${id}x` }, edit: { "name.ka": `${name} II` }, edited: `${name} II` };
  },
  reviews: async (page) => {
    const studio = `Studio ${uid()}`, vendor = await newVendor(page, studio), user = await newUser(page, "host"), text = `Lovely ${uid()}`;
    return { values: { vendor, user, rating: "4", text }, title: `${studio} · 4/5`, filters: { vendor, user, rating: "4", text, hidden: "no" }, miss: { rating: "1" }, edit: { rating: "5" }, edited: `${studio} · 5/5` };
  },
};

for (const name of NAMES)
  test(`${name}: create, view, filter, edit, delete`, async ({ browser }) => {
    const page = await admin(browser);
    const problems = watch(page);
    const c = await CASES[name](page);
    const heading = (text: string) => page.getByRole("heading", { name: text, exact: true });

    await page.goto(`/admin/${name}`);
    await page.getByRole("link", { name: a.create, exact: true }).click();
    await page.waitForURL(`**/admin/${name}/new`);
    if (name === "photos") await upload(page, "url");
    await fill(page, c.values);
    const id = await saved(page, name);
    await expect(heading(c.title)).toBeVisible();

    await page.goto(`/admin/${name}`);
    await fill(page, c.filters);
    await page.getByRole("button", { name: a.apply }).click();
    await page.waitForURL(`**/admin/${name}?**`);
    await found(page, 1);
    for (const [key, value] of Object.entries(c.filters)) await expect(field(page, key), key).toHaveValue(value);
    await expect(page.getByRole("link", { name: `${a.view}: ${c.title}`, exact: true })).toHaveAttribute("href", `/admin/${name}/${id}`);
    await fill(page, c.miss);
    await page.getByRole("button", { name: a.apply }).click();
    await found(page, 0);
    await page.goBack();
    await found(page, 1);

    await page.getByRole("link", { name: `${t.common.edit}: ${c.title}`, exact: true }).click();
    await page.waitForURL(`**/${id}/edit`);
    for (const [key, value] of Object.entries(c.edit)) {
      await expect(field(page, key), key).toHaveValue(c.values[key] ?? "free");
      await fill(page, { [key]: value });
    }
    expect(await saved(page, name)).toBe(id);
    await expect(heading(c.edited)).toBeVisible();
    // Fields that were not touched keep their values.
    await page.goto(`/admin/${name}/${id}/edit`);
    for (const [key, value] of Object.entries({ ...c.values, ...c.edit }))
      if (key !== "password" && (await field(page, key).count())) await expect(field(page, key), key).toHaveValue(key === "website" ? /example\.com/ : value);

    for (const path of [`/admin/${name}/${id}`, `/admin/${name}/${id}/edit`]) expect(await (await page.request.get(path)).text(), path).not.toMatch(SECRETS);

    await page.goto(`/admin/${name}/${id}`);
    await remove(page, c.edited, a.deleteNote[name as keyof typeof a.deleteNote]);
    await page.waitForURL(`**/admin/${name}`);
    expect(await status(page, `/admin/${name}/${id}`)).toBe(404);
    expect(problems).toEqual([]);
  });

test("dashboard: every collection's number, charts, and links to a filtered table", async ({ browser }) => {
  const page = await admin(browser);
  const problems = watch(page);
  const title = `Gala ${uid()}`;
  const event = await newEvent(page, title);
  for (let i = 0; i < 2; i++) await create(page, "rsvps", { name: `Guest ${uid()}`, event });
  await newUser(page, "vendor");
  await page.goto("/admin");
  const main = page.getByRole("main");
  for (const name of NAMES) await expect(main.getByRole("link", { name: `${a.openTable}: ${a.collections[name]}`, exact: true })).toContainText(/\d+/);
  for (const name of ["users", "events", "rsvps", "vendors", "photos", "reviews"] as const) await expect(main.locator(`li > a[href="/admin/${name}"]`).filter({ hasText: /\+\d+ in the last 7 days/ })).toHaveCount(1);
  const card = (heading: string) => main.locator("[data-slot=card]").filter({ has: page.locator("[data-slot=card-title]", { hasText: heading }) });
  await expect(card(a.latest).getByRole("link")).toHaveCount(6);
  await expect(card(a.perDay).locator(".recharts-area-curve").first()).toBeVisible();
  await expect(card(a.byType).locator(".recharts-pie-sector").first()).toBeVisible();
  await card(a.monthly).locator(".recharts-bar-rectangle path").last().hover();
  await expect(card(a.monthly).locator(".recharts-tooltip-wrapper")).toContainText(/\d+/);
  await expect(card(a.byType).getByRole("link", { name: new RegExp(`^${t.eventTypes.wedding}: \\d+$`) })).toHaveAttribute("href", "/admin/events?type=wedding");
  await expect(page.getByText(a.collections.files)).toHaveCount(0);
  // Georgian words are longer: they must fit a phone too.
  const phone = await page.context().newPage();
  await phone.setViewportSize({ width: 390, height: 800 });
  await phone.context().addCookies([{ name: "lang", value: "ka", url: "http://localhost:3100" }]);
  await phone.goto("/admin");
  await expect(phone.locator("html")).toHaveAttribute("lang", "ka");
  await expect(phone.locator(".recharts-bar-rectangle path").first()).toBeVisible();
  expect(await phone.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await phone.close();
  await page.context().addCookies([{ name: "lang", value: "en", url: "http://localhost:3100" }]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("main").getByRole("link", { name: new RegExp(`^${a.roles.vendor}: \\d+$`) }).click();
  await page.waitForURL("**/admin/users?role=vendor");
  await expect(field(page, "role")).toHaveValue("vendor");
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  await expect(rows.filter({ has: page.getByRole("cell", { name: a.roles.vendor, exact: true }) })).toHaveCount(await rows.count());
  expect(problems).toEqual([]);

  for (const path of ["/admin/files", "/admin/nonsense", "/admin/constructor", "/admin/files/new", "/admin/users/000000000000000000000bad"]) expect(await status(page, path), path).toBe(404);
});

test("rows, switches and a photo in a form", async ({ browser }) => {
  const page = await admin(browser);
  const problems = watch(page);
  const owner = await newUser(page, "host");
  await page.goto("/admin/events/new");
  await fill(page, { title: `Party ${uid()}`, owner, type: "wedding", date: "2031-05-06T18:00" });
  const rows = block(page, "timeline");
  const row = (i: number) => rows.locator("[data-slot=field] > div > div, > div > div").filter({ has: page.getByRole("textbox") }).nth(i);
  for (const [i, title] of ["Ceremony", "Mistake", "Dinner"].entries()) {
    await rows.getByRole("button", { name: a.addRow }).click();
    await row(i).getByLabel(a.fields.title).fill(title);
    await row(i).getByLabel(a.fields.time).fill(`1${i}.30`);
  }
  await rows.getByRole("button", { name: `${t.common.delete}: ${a.fields.timeline}` }).nth(1).click();
  await page.getByRole("checkbox", { name: a.fields.adultsOnly }).click();
  await page.getByRole("checkbox", { name: a.fields.envelope }).click();
  await upload(page, "coverUrl");
  const id = await saved(page, "events");

  const value = (label: string) => page.locator("dl > div").filter({ has: page.getByText(label, { exact: true }) }).locator("dd");
  await expect(value(a.fields.timeline).getByRole("cell")).toHaveText(["10:30", "Ceremony", a.empty, "12:30", "Dinner", a.empty]);
  await expect(value(a.fields.adultsOnly)).toHaveText(a.yes);
  await expect(value(a.fields.envelope)).toHaveText(a.no);
  const src = (await value(a.fields.coverUrl).locator("img").getAttribute("src"))!;
  expect(await status(page, src)).toBe(200);
  // An event made here gets the usual checklist, like one made by its host.
  await expect(value(a.fields.checklist).getByRole("row").nth(1)).toBeVisible();

  await page.goto(`/admin/events/${id}/edit`);
  await expect(page.getByRole("checkbox", { name: a.fields.adultsOnly })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: a.fields.envelope })).not.toBeChecked();
  await row(1).getByLabel(a.fields.place).fill("Garden");
  await block(page, "coverUrl").getByRole("button", { name: `${t.common.delete}: ${a.fields.coverUrl}` }).click();
  await saved(page, "events");
  await expect(value(a.fields.timeline).getByRole("cell")).toHaveText(["10:30", "Ceremony", a.empty, "12:30", "Dinner", "Garden"]);
  await expect(value(a.fields.coverUrl)).toHaveText(a.empty);
  expect(problems).toEqual([]);
});

test("wrong input names the field and keeps what was typed", async ({ browser }) => {
  const page = await admin(browser);
  const title = `Party ${uid()}`, owner = await newUser(page, "host");
  await page.goto("/admin/events/new");
  await fill(page, { title, owner, type: "wedding", date: "2031-05-06T18:00", "colors.primary": "red" });
  await block(page, "timeline").getByRole("button", { name: a.addRow }).click();
  await block(page, "timeline").getByLabel(a.fields.title).fill("Ceremony");
  await block(page, "timeline").getByLabel(a.fields.time).fill("99:99");
  const alert = page.getByRole("main").getByRole("alert");
  const wrong = async (text: string) => {
    await save(page);
    await expect(alert).toHaveText(text);
    await expect(page).toHaveURL(/\/new$/);
  };
  await wrong(`Check this field: ${a.fields["colors.primary"]}.`);
  await fill(page, { "colors.primary": "#aa3344" });
  await wrong(`Check this field: ${a.fields.timeline}.`);
  await block(page, "timeline").getByLabel(a.fields.time).fill("18:00");
  // The account number is checked only while the gift fund is on.
  await page.getByRole("checkbox", { name: a.fields["gift.enabled"] }).click();
  await fill(page, { "gift.iban": "GE00" });
  await wrong(`Check this field: ${a.fields["gift.iban"]}.`);
  for (const [key, value] of Object.entries({ title, owner, type: "wedding", date: "2031-05-06T18:00", "gift.iban": "GE00" })) await expect(field(page, key), key).toHaveValue(value);
  await expect(block(page, "timeline").getByLabel(a.fields.title)).toHaveValue("Ceremony");
  await fill(page, { "gift.iban": "" });
  await saved(page, "events");

  const slug = `cat-${uid()}`;
  await create(page, "categories", { "name.ka": slug, slug });
  await page.goto("/admin/categories/new");
  await fill(page, { "name.ka": "სხვა", slug });
  await wrong(a.wrongField.slug);
  await fill(page, { slug: "two words" });
  await wrong(a.wrongField.slug);
  await expect(field(page, "name.ka")).toHaveValue("სხვა");
});

test("an edit never overwrites a change made since the form was opened", async ({ browser }) => {
  const { page: host, eventId } = await hostWithEvent(browser);
  const page = await admin(browser);
  await page.goto(`/admin/events/${eventId}/edit`);
  await host.goto(`/dashboard/${eventId}/details`);
  const title = `Renamed ${uid()}`;
  await host.locator("[name=title]").fill(title);
  await host.getByRole("button", { name: t.common.save, exact: true }).click();
  await expect(host.getByText(t.common.saved, { exact: true })).toBeVisible();

  await fill(page, { locationName: "Batumi" });
  await save(page);
  await expect(page.getByText(a.wrongField._version)).toBeVisible();
  await expect(field(page, "locationName")).toHaveValue("Batumi");
  await page.reload();
  await expect(field(page, "title")).toHaveValue(title);
  await expect(field(page, "locationName")).toHaveValue("Telavi");
  await fill(page, { locationName: "Batumi" });
  await saved(page, "events");
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
});

test("a used email is refused; a user made here can sign in, also after an edit", async ({ browser }) => {
  const page = await admin(browser);
  const name = `User ${uid()}`, email = `${uid()}@example.test`;
  const id = await create(page, "users", { name, email, role: "host", password: PASSWORD });
  await page.goto("/admin/users/new");
  await fill(page, { name: "Second", email: email.toUpperCase(), role: "vendor", password: PASSWORD });
  await save(page);
  await expect(page.getByText(a.wrongField.email)).toBeVisible();
  await expect(field(page, "name")).toHaveValue("Second");
  await page.goto(`/admin/users?email=${email}`);
  await found(page, 1);

  const enter = async (password: string) => {
    const user = await visitor(browser);
    await signIn(user, email, password);
    return user;
  };
  await (await enter(PASSWORD)).waitForURL("**/dashboard");
  // An empty password field keeps the password, a filled one replaces it.
  await page.goto(`/admin/users/${id}/edit`);
  await fill(page, { name: `${name} II` });
  await saved(page, "users");
  await (await enter(PASSWORD)).waitForURL("**/dashboard");
  await page.goto(`/admin/users/${id}/edit`);
  await fill(page, { password: "another-e2e-password" });
  await saved(page, "users");
  await expect((await enter(PASSWORD)).getByText(t.auth.invalid)).toBeVisible();
  await (await enter("another-e2e-password")).waitForURL("**/dashboard");
});

test("role changes and deletion reach a signed-in user at once; their event goes too", async ({ browser }) => {
  const { page: host, email, eventId } = await hostWithEvent(browser);
  const page = await admin(browser);
  await page.goto(`/admin/users?email=${encodeURIComponent(email)}`);
  await found(page, 1);
  const id = (await page.getByRole("link", { name: `${a.view}: Test User` }).getAttribute("href"))!.split("/").pop()!;
  const setRole = async (role: string) => {
    await page.goto(`/admin/users/${id}/edit`);
    await fill(page, { role });
    await saved(page, "users");
  };

  await setRole("admin");
  await host.goto("/admin/users");
  await expect(host.getByRole("heading", { name: a.collections.users, exact: true })).toBeVisible();
  // The new admin can't lock or delete themselves.
  await host.goto(`/admin/users/${id}/edit`);
  await fill(host, { role: "host" });
  await save(host);
  await expect(host.getByText(a.wrongField.role)).toBeVisible();
  await host.goto(`/admin/users/${id}`);
  await remove(host, "Test User", a.deleteNote.users);
  await expect(host.getByText(a.deleteError.self)).toBeVisible();

  await setRole("host");
  await host.goto("/admin/users");
  await expect(host).toHaveURL("/");
  await host.goto(`/dashboard/${eventId}/details`);
  await expect(host).toHaveURL(/\/details$/);

  expect(await status(page, `/admin/events/${eventId}`)).toBe(200);
  await page.goto(`/admin/users/${id}`);
  await remove(page, "Test User", a.deleteNote.users);
  await page.waitForURL("**/admin/users");
  for (const path of [`/admin/users/${id}`, `/admin/events/${eventId}`]) expect(await status(page, path), path).toBe(404);
  await page.goto(`/invite/${eventId}`);
  await expect(page.getByText(t.invite.notFound)).toBeVisible();
  await host.goto("/dashboard");
  await expect(host).toHaveURL(/\/login/);
});

test("a category in use can't be deleted", async ({ browser }) => {
  const page = await admin(browser);
  const slug = `cat-${uid()}`, studio = `Studio ${uid()}`;
  const category = await create(page, "categories", { "name.ka": slug, slug });
  const vendor = await newVendor(page, studio, slug);
  await page.goto(`/admin/categories/${category}`);
  await remove(page, slug);
  await expect(page.getByText(a.deleteError.inUse)).toBeVisible();
  expect(await status(page, `/admin/categories/${category}`)).toBe(200);
  await page.goto(`/admin/vendors/${vendor}`);
  await remove(page, studio, a.deleteNote.vendors);
  await page.waitForURL("**/admin/vendors");
  await page.goto(`/admin/categories/${category}`);
  await remove(page, slug);
  await page.waitForURL("**/admin/categories");
  expect(await status(page, `/admin/categories/${category}`)).toBe(404);
});

test("pages of 20, and date filters in Tbilisi days", async ({ browser }) => {
  const page = await admin(browser);
  const event = await newEvent(page), prefix = `Guest ${uid()}`;
  const tabs = await Promise.all([page, page.context().newPage(), page.context().newPage()]);
  await Promise.all(tabs.map(async (tab, n) => {
    for (let i = 0; i < 7; i++) await create(tab, "rsvps", { name: `${prefix} ${n}-${i}`, event });
  }));
  const names = () => page.locator("tbody tr td:first-child").allTextContents();
  await page.goto(`/admin/rsvps?event=${event}`);
  await found(page, 21);
  await expect(page.locator("tbody tr")).toHaveCount(20);
  const first = await names();
  await page.getByRole("link", { name: a.next, exact: true }).click();
  await page.waitForURL("**&page=2");
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  expect(new Set([...first, ...(await names())]).size).toBe(21);
  await expect(page.getByRole("link", { name: a.next, exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: a.prev, exact: true }).click();
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  for (const [asked, shown] of [["99", 2], ["-1", 1], ["abc", 1]] as const) {
    await page.goto(`/admin/rsvps?event=${event}&page=${asked}`);
    await expect(page.getByText(`Page ${shown} of 2`), asked).toBeVisible();
  }

  const day = (offset: number) => new Date(Date.now() + 4 * 3_600_000 + offset * 86_400_000).toISOString().slice(0, 10);
  for (const [query, n] of [
    [`createdAtFrom=${day(-1)}&createdAtTo=${day(0)}`, 21], [`createdAtTo=${day(-2)}`, 0], [`createdAtFrom=${day(1)}`, 0], ["createdAtFrom=nonsense", 21],
  ] as const) {
    await page.goto(`/admin/rsvps?event=${event}&${query}`);
    await found(page, n);
  }

  // Half past midnight in Tbilisi is still the day before in UTC.
  const title = `Night ${uid()}`;
  await create(page, "events", { title, owner: await newUser(page, "host"), type: "wedding", date: "2031-05-06T00:30" });
  for (const [from, to, n] of [["2031-05-06", "2031-05-06", 1], ["2031-05-05", "2031-05-05", 0], ["", "2031-05-05", 0], ["2031-05-07", "", 0]] as const) {
    await page.goto(`/admin/events?title=${title}&dateFrom=${from}&dateTo=${to}`);
    await found(page, n);
  }
});

test("secrets of real accounts, events and replies never reach the page", async ({ browser }) => {
  const { page: host, email, eventId } = await hostWithEvent(browser);
  const summary = /\/summary\/([\w-]{16})/;
  await host.goto(`/dashboard/${eventId}/summary`);
  const token = summary.exec(await host.content())![1];
  const guest = await visitor(browser);
  await guest.goto(`/invite/${eventId}`);
  await skipEnvelope(guest);
  await guest.locator("#rsvp-name").fill("Mariam Kapanadze");
  await guest.getByRole("radio", { name: t.rsvp.yes }).click();
  await guest.getByRole("button", { name: t.rsvp.submit }).click();
  await expect(guest.getByText(t.rsvp.thanksYes)).toBeVisible();
  const device = /[a-f0-9]{32}/.exec(await guest.evaluate(() => JSON.stringify({ ...localStorage })))![0];

  const page = await admin(browser);
  for (const [name, query] of [["users", `email=${encodeURIComponent(email)}`], ["events", `owner=`], ["rsvps", `event=${eventId}`]] as const) {
    const list = `/admin/${name}?${query}`;
    await page.goto(list);
    const id = name === "events" ? eventId : (await page.locator("tbody tr").getByRole("link", { name: new RegExp(`^${a.view}:`) }).getAttribute("href"))!.split("/").pop();
    for (const path of [list, `/admin/${name}/${id}`, `/admin/${name}/${id}/edit`]) {
      const response = await page.request.get(path);
      expect(response.status(), path).toBe(200);
      const html = await response.text();
      expect(html, path).not.toMatch(SECRETS);
      expect(html.includes(token) || html.includes(device), path).toBe(false);
    }
  }
});

test("side menu, search and the bell", async ({ browser }) => {
  const page = await admin(browser);
  const problems = watch(page);
  const title = `Garden ${uid()}`;
  const event = await newEvent(page, title);
  const studio = `Studio ${uid()}`;
  const vendor = await newVendor(page, studio);
  await page.goto(`/admin/vendors/${vendor}/edit`);
  await fill(page, { status: "pending" });
  await saved(page, "vendors");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin");
  const menu = page.getByRole("navigation", { name: a.title });
  await menu.getByRole("link", { name: a.collections.events, exact: true }).click();
  await page.waitForURL("**/admin/events");
  await expect(menu.getByRole("link", { name: a.collections.events, exact: true })).toHaveAttribute("aria-current", "page");

  const box = page.getByRole("searchbox", { name: a.search });
  await box.fill(title.toUpperCase());
  await box.press("Enter");
  await page.waitForURL("**/admin/search?q=*");
  await expect(page.getByRole("main").getByRole("link", { name: title })).toHaveAttribute("href", `/admin/events/${event}`);
  await box.fill(`nothing ${uid()}`);
  await box.press("Enter");
  await expect(page.getByText(a.none)).toBeVisible();

  await page.getByRole("link", { name: new RegExp(`^${a.attention}: [1-9]`) }).click();
  await page.waitForURL("**/admin/requests");
  await expect(page.getByRole("link", { name: studio })).toBeVisible();

  // A phone has the same menu behind a button.
  await page.setViewportSize({ width: 390, height: 800 });
  await page.getByRole("button", { name: t.nav.menu }).click();
  await page.getByRole("dialog").getByRole("link", { name: a.collections.users, exact: true }).click();
  await page.waitForURL("**/admin/users");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("only admins get in, by page or by request", async ({ browser }) => {
  const page = await admin(browser);
  const slug = `cat-${uid()}`;
  const id = await create(page, "categories", { "name.ka": slug, slug });
  const paths = ["/admin", "/admin/requests", "/admin/search?q=cat", "/admin/users", "/admin/users/new", "/admin/categories", `/admin/categories/${id}`, `/admin/categories/${id}/edit`];

  // The delete request an admin's browser would send, caught before it leaves.
  let sent: { headers: Record<string, string>; data: string } | undefined;
  await page.route(`**/admin/categories/${id}`, async (route) => {
    const r = route.request();
    if (r.method() !== "POST") return route.continue();
    sent = { headers: { "next-action": r.headers()["next-action"], "content-type": r.headers()["content-type"], accept: "text/x-component" }, data: r.postData()! };
    await route.abort();
  });
  await remove(page, slug);
  await expect.poll(() => sent?.headers["next-action"]).toBeTruthy();
  await page.unrouteAll();

  for (const role of [null, "host", "vendor"] as const) {
    const other = await visitor(browser);
    if (role) await signUp(other, role);
    for (const path of paths) {
      const response = await other.request.get(path, { maxRedirects: 0 });
      expect(response.status(), `${role} ${path}`).toBe(307);
      expect(response.headers().location, `${role} ${path}`).toMatch(role ? /^\/$/ : /\/login/);
      expect(await response.text(), `${role} ${path}`).not.toContain(slug);
    }
    await other.goto("/admin");
    await expect(other).toHaveURL(role ? "/" : /\/login/);
    await other.request.post(`/admin/categories/${id}`, { ...sent, maxRedirects: 0 });
    expect(await status(page, `/admin/categories/${id}`), `deleted by ${role}`).toBe(200);
  }
  // The same request does work for the admin, so the check above means something.
  await page.request.post(`/admin/categories/${id}`, sent);
  expect(await status(page, `/admin/categories/${id}`)).toBe(404);
});

test("no sideways scroll on a computer or a phone", async ({ browser }) => {
  const page = await admin(browser);
  const problems = watch(page);
  const event = await newEvent(page, `Party ${"long".repeat(20)} ${uid()}`);
  await create(page, "rsvps", { name: `Guest ${uid()}`, event });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/admin", "/admin/requests", "/admin/search?q=long", ...NAMES.flatMap((n) => [`/admin/${n}`, `/admin/${n}/new`]), `/admin/events/${event}`, `/admin/events/${event}/edit`]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBe(0);
    }
  }
  // On a phone the filters are folded behind one button.
  await page.goto("/admin/users");
  await expect(field(page, "email")).toBeHidden();
  await page.getByRole("button", { name: a.filters }).click();
  await expect(field(page, "email")).toBeVisible();
  expect(problems).toEqual([]);
});
