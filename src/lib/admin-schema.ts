import { z } from "zod";
import { AGE_GROUPS, BANKS, CITIES, GUEST_STATUSES, NEW_EVENT_TYPES, PLAN_IDS, TEMPLATES } from "./config";
import type { CollectionName } from "./data/types";
import { escapeRegex, isId, newId } from "./data/util";
import { normTime, toInputs } from "./event-utils";

/*
 * What the admin panel shows, filters and edits in each collection. Tables, filters, forms and checks are all built from this.
 * Sign-in secrets (passwordHash, googleId), summaryToken and deviceId are left out on purpose, so they never reach the browser.
 */

/** "files" exists only in MongoDB: photos stored there before Cloudinary. */
export type AdminCollection = CollectionName | "files";

export interface AdminField {
  /** Field name; "gift.iban" is a field inside an object. */
  key: string;
  kind: "text" | "area" | "email" | "password" | "slug" | "color" | "time" | "url" | "image" | "images" | "number" | "bool" | "select" | "ref" | "refs" | "datetime" | "rows" | "readonly";
  required?: boolean;
  /** Longest text, or largest number. */
  max?: number;
  min?: number;
  /** Whole numbers only. */
  int?: boolean;
  /** Only https:// links. */
  https?: boolean;
  options?: readonly string[];
  ref?: CollectionName;
  /** Which records a new choice offers, e.g. only hosts. */
  refRole?: "host" | "vendor";
  /** Columns of a "rows" field; `ids`: each row has its own _id. */
  sub?: AdminField[];
  ids?: boolean;
  /** Left empty: store "" or 0 instead of removing the field. */
  blank?: boolean;
  /** Filled in on a new record. */
  start?: string;
  /** A switch that is on unless `false` is stored. */
  defaultOn?: boolean;
  /** Chosen when creating, fixed afterwards. */
  createOnly?: boolean;
  table?: boolean;
  filter?: boolean;
}

const created: AdminField = { key: "createdAt", kind: "readonly", table: true, filter: true };
const MONEY = 10_000_000;

export const ADMIN: Record<AdminCollection, { fields: AdminField[]; /** Counted value by value on the dashboard. */ group?: string; viewOnly?: boolean }> = {
  users: {
    group: "role",
    fields: [
      { key: "name", kind: "text", required: true, max: 100, table: true, filter: true },
      { key: "email", kind: "email", required: true, max: 200, table: true, filter: true },
      { key: "role", kind: "select", options: ["host", "vendor", "admin"], required: true, table: true, filter: true },
      { key: "password", kind: "password", required: true, min: 8, max: 200 },
      { key: "photoUrl", kind: "image" },
      { key: "favorites", kind: "refs", ref: "vendors" },
      { key: "providers", kind: "readonly" },
      created,
    ],
  },
  events: {
    group: "type",
    fields: [
      { key: "title", kind: "text", required: true, max: 120, table: true, filter: true },
      { key: "owner", kind: "ref", ref: "users", refRole: "host", required: true, table: true, filter: true },
      { key: "type", kind: "select", options: NEW_EVENT_TYPES, required: true, createOnly: true, table: true, filter: true },
      { key: "plan", start: "free", kind: "select", options: PLAN_IDS, required: true, table: true, filter: true },
      { key: "date", kind: "datetime", required: true, table: true, filter: true },
      { key: "rsvpDeadline", kind: "datetime" },
      { key: "hosts", kind: "text", max: 120, blank: true },
      { key: "locationName", kind: "text", max: 160, blank: true, filter: true },
      { key: "address", kind: "text", max: 200 },
      { key: "mapUrl", kind: "url", max: 500 },
      { key: "message", kind: "area", max: 1500 },
      { key: "template", start: "classic", kind: "select", options: TEMPLATES, required: true },
      { key: "colors.primary", kind: "color" },
      { key: "colors.accent", kind: "color" },
      { key: "colors.surface", kind: "color" },
      { key: "envelope", kind: "bool", defaultOn: true },
      { key: "adultsOnly", kind: "bool" },
      { key: "expectedGuests", kind: "number", int: true, max: 100_000 },
      { key: "coverUrl", kind: "image" },
      { key: "videoUrl", kind: "text", max: 500 },
      { key: "timeline", kind: "rows", max: 20, sub: [
        { key: "time", kind: "time", blank: true }, { key: "title", kind: "text", required: true, max: 120 }, { key: "place", kind: "text", max: 120 },
      ] },
      { key: "gift.enabled", kind: "bool" },
      { key: "gift.title", kind: "text", max: 80 },
      { key: "gift.bank", start: "tbc", kind: "select", options: BANKS, required: true },
      { key: "gift.iban", kind: "text", max: 40, blank: true },
      { key: "gift.holder", kind: "text", max: 120, blank: true },
      { key: "gift.fee", kind: "number", max: 100_000 },
      { key: "package.mode", kind: "select", options: ["perGuest", "fixed", "kidsCenter"] },
      { key: "package.basePrice", kind: "number", max: MONEY, blank: true },
      { key: "package.parentsOrder", kind: "number", max: 1_000_000 },
      { key: "package.includedAdults", kind: "number", int: true, max: 100_000, blank: true },
      { key: "package.includedKids", kind: "number", int: true, max: 100_000, blank: true },
      { key: "package.extraAdult", kind: "number", max: 1_000_000, blank: true },
      { key: "package.extraKid", kind: "number", max: 1_000_000, blank: true },
      { key: "package.babiesFree", start: "on", kind: "bool" },
      { key: "selectedVendors", kind: "refs", ref: "vendors" },
      { key: "budget", kind: "rows", ids: true, max: 200, sub: [
        { key: "title", kind: "text", required: true, max: 100 }, { key: "planned", kind: "number", max: MONEY, blank: true }, { key: "spent", kind: "number", max: MONEY, blank: true },
      ] },
      { key: "checklist", kind: "rows", ids: true, max: 200, sub: [
        { key: "title", kind: "text", required: true, max: 160 }, { key: "monthsBefore", kind: "number", int: true, max: 24, blank: true }, { key: "done", kind: "bool" },
      ] },
      created,
    ],
  },
  rsvps: {
    group: "status",
    fields: [
      { key: "name", kind: "text", required: true, max: 80, table: true, filter: true },
      { key: "event", kind: "ref", ref: "events", required: true, createOnly: true, table: true, filter: true },
      { key: "status", start: "yes", kind: "select", options: GUEST_STATUSES, required: true, table: true, filter: true },
      { key: "ageGroup", start: "adult", kind: "select", options: AGE_GROUPS, required: true, table: true, filter: true },
      { key: "group", kind: "text", max: 80, filter: true },
      { key: "note", kind: "area", max: 500 },
      { key: "members", kind: "rows", max: 20, sub: [
        { key: "name", kind: "text", required: true, max: 80 }, { key: "ageGroup", kind: "select", options: AGE_GROUPS, required: true },
      ] },
      { key: "source", kind: "readonly", options: ["guest", "host"], table: true, filter: true },
      created,
    ],
  },
  photos: {
    fields: [
      { key: "url", kind: "image", required: true, table: true },
      { key: "event", kind: "ref", ref: "events", required: true, createOnly: true, table: true, filter: true },
      { key: "uploaderName", kind: "text", max: 60, table: true, filter: true },
      created,
    ],
  },
  vendors: {
    group: "status",
    fields: [
      { key: "name", kind: "text", required: true, max: 100, table: true, filter: true },
      { key: "owner", kind: "ref", ref: "users", refRole: "vendor" },
      { key: "category", kind: "ref", ref: "categories", required: true, table: true, filter: true },
      { key: "city", kind: "select", options: CITIES.map((c) => c.id), required: true, table: true, filter: true },
      { key: "status", start: "approved", kind: "select", options: ["draft", "pending", "approved", "rejected"], required: true, table: true, filter: true },
      { key: "rejectReason", kind: "text", max: 300 },
      { key: "featured", kind: "bool", table: true, filter: true },
      { key: "featuredRequested", kind: "bool", filter: true },
      { key: "priceFrom", kind: "number", int: true, max: 1_000_000 },
      { key: "priceTo", kind: "number", int: true, max: 1_000_000 },
      { key: "capacity", kind: "number", int: true, max: 1_000_000 },
      { key: "short.ka", kind: "text", required: true, max: 160 },
      { key: "short.en", kind: "text", max: 160 },
      { key: "description.ka", kind: "area", required: true, max: 5000 },
      { key: "description.en", kind: "area", max: 5000 },
      { key: "phone", kind: "text", max: 30 },
      { key: "whatsapp", kind: "text", max: 30 },
      { key: "viber", kind: "text", max: 30 },
      { key: "instagram", kind: "text", max: 120 },
      { key: "website", kind: "text", max: 300 },
      { key: "facebook", kind: "text", max: 300 },
      { key: "address", kind: "text", max: 200 },
      { key: "mapUrl", kind: "url", https: true, max: 1000 },
      { key: "coverUrl", kind: "image" },
      { key: "photos", kind: "images", max: 12 },
      { key: "services", kind: "rows", max: 30, sub: [
        { key: "name", kind: "text", required: true, max: 120 }, { key: "price", kind: "number", max: 1_000_000, blank: true }, { key: "unit", kind: "text", max: 40 },
      ] },
      { key: "ratingAvg", kind: "readonly" },
      { key: "ratingCount", kind: "readonly" },
      created,
    ],
  },
  categories: {
    fields: [
      { key: "icon", kind: "text", max: 8, blank: true, table: true },
      { key: "name.ka", kind: "text", required: true, max: 60, table: true, filter: true },
      { key: "name.en", kind: "text", max: 60, table: true, filter: true },
      { key: "slug", kind: "slug", createOnly: true, required: true, max: 40, table: true, filter: true },
      { key: "order", kind: "number", int: true, max: 10_000, blank: true, table: true },
      created,
    ],
  },
  reviews: {
    group: "rating",
    fields: [
      { key: "vendor", kind: "ref", ref: "vendors", required: true, createOnly: true, table: true, filter: true },
      { key: "user", kind: "ref", ref: "users", required: true, createOnly: true, table: true, filter: true },
      { key: "rating", kind: "select", options: ["1", "2", "3", "4", "5"], required: true, table: true, filter: true },
      { key: "text", kind: "area", max: 2000, blank: true, table: true, filter: true },
      { key: "hidden", kind: "bool", table: true, filter: true },
      created,
    ],
  },
  files: {
    viewOnly: true,
    fields: [
      { key: "preview", kind: "image", table: true },
      { key: "_id", kind: "readonly", table: true, filter: true },
      { key: "type", kind: "readonly", options: ["image/jpeg", "image/png", "image/webp", "image/gif"], table: true, filter: true },
      { key: "size", kind: "readonly", table: true },
      created,
    ],
  },
};
export const ADMIN_COLLECTIONS = Object.keys(ADMIN) as AdminCollection[];
export const isAdminCollection = (v: string): v is AdminCollection => Object.hasOwn(ADMIN, v);
export const isDateField = (f: AdminField) => f.kind === "datetime" || f.key === "createdAt";

/** Reads "gift.iban" out of a record. */
export function getPath(doc: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined | null)?.[k], doc);
}

/** `key` names the field that was filled in wrong. */
export class AdminFieldError extends Error {
  constructor(public key: string) {
    super(key);
  }
}

const IMAGE = z.union([z.string().regex(/^\/(files|mock)\/[\w.-]+$/), z.url({ protocol: /^https$/ }).max(1000)]);
const SHAPES: Partial<Record<AdminField["kind"], z.ZodType>> = {
  email: z.email(),
  slug: z.string().regex(/^[a-z0-9-]{2,40}$/),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  url: z.url({ protocol: /^https?$/ }),
  image: IMAGE,
};

/** One posted value, checked and in the form it is stored. undefined = empty. */
function clean(f: AdminField, input: string, path = f.key): unknown {
  const raw = f.kind === "password" ? input : input.trim();
  const bad = () => new AdminFieldError(path);
  if (f.kind === "bool") return f.defaultOn ? (raw ? undefined : false) : !!raw;
  if (!raw) {
    if (f.required) throw bad();
    return f.blank ? (f.kind === "number" ? 0 : "") : undefined;
  }
  switch (f.kind) {
    case "number": {
      const n = Number(raw.replace(",", "."));
      if (!Number.isFinite(n) || (f.int && !Number.isInteger(n)) || n < (f.min ?? 0) || n > (f.max ?? Infinity)) throw bad();
      return n;
    }
    case "select":
      if (!f.options?.includes(raw)) throw bad();
      return raw;
    case "datetime": {
      // Typed in Tbilisi time (UTC+4, no daylight saving).
      const d = new Date(`${raw}:00+04:00`);
      if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(raw) || Number.isNaN(d.getTime())) throw bad();
      // new Date() turns 30 February into 2 March; a year like 0005 is a typing slip.
      if (Object.values(toInputs(d.toISOString())).join("T") !== raw || raw < "2000") throw bad();
      return d.toISOString();
    }
    case "time":
      if (!normTime(raw)) throw bad();
      return normTime(raw);
    default: {
      const value = f.kind === "email" || f.kind === "slug" ? raw.toLowerCase() : raw;
      if (value.length > (f.max ?? 1000) || value.length < (f.min ?? 0) || (f.https && !value.startsWith("https://")) || SHAPES[f.kind]?.safeParse(value).success === false) throw bad();
      return value;
    }
  }
}

function list(f: AdminField, raw: string): unknown[] {
  try {
    return z.array(z.unknown()).max(f.max ?? 100).parse(JSON.parse(raw || "[]"));
  } catch {
    throw new AdminFieldError(f.key);
  }
}

/** The posted form as { "gift.iban": value }. Throws AdminFieldError for the first wrong field. */
export function parseForm(fields: AdminField[], fd: FormData, creating: boolean) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.kind === "readonly" || (f.createOnly && !creating)) continue;
    const raw = String(fd.get(f.key) ?? "");
    if (f.kind === "refs") out[f.key] = [...new Set(fd.getAll(f.key).map(String))].filter(isId);
    else if (f.kind === "images") out[f.key] = list(f, raw).map((v) => clean({ key: f.key, kind: "image", required: true }, String(v)));
    else if (f.kind === "rows")
      out[f.key] = list(f, raw).map((item) => {
        const row = (item ?? {}) as Record<string, unknown>;
        const entries = f.sub!.map((s) => [s.key, clean(s, row[s.key] === false ? "" : String(row[s.key] ?? ""), f.key)] as const);
        return { ...(f.ids ? { _id: isId(row._id) ? row._id : newId() } : {}), ...Object.fromEntries(entries.filter(([, v]) => v !== undefined)) };
      });
    // Editing: an empty password keeps the current one.
    else out[f.key] = clean(f.kind === "password" && !creating ? { ...f, required: false } : f, raw);
  }
  return out;
}

/** "gift.iban" values folded into whole objects, over what the record already has. Empty objects become undefined. */
export function nest(flat: Record<string, unknown>, before?: object | null) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat)) {
    const [top, sub] = key.split(".");
    if (!sub) {
      out[top] = value;
      continue;
    }
    const obj = (out[top] ??= { ...(getPath(before, top) as object | undefined) }) as Record<string, unknown>;
    if (value === undefined) delete obj[sub];
    else obj[sub] = value;
  }
  for (const [k, v] of Object.entries(out)) if (v && typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length) out[k] = undefined;
  return out;
}

/** Table filters from the page address. Unknown or malformed ones are ignored. */
export function buildFilter(fields: AdminField[], get: (name: string) => string) {
  const filter: Record<string, unknown> = {};
  for (const f of fields.filter((x) => x.filter)) {
    if (isDateField(f)) {
      const day = (name: string, time: string) => {
        const d = new Date(`${get(name)}T${time}+04:00`);
        return /^\d{4}-\d\d-\d\d$/.test(get(name)) && !Number.isNaN(d.getTime()) && toInputs(d.toISOString()).date === get(name) ? d.toISOString() : undefined;
      };
      const from = day(`${f.key}From`, "00:00:00.000"), to = day(`${f.key}To`, "23:59:59.999");
      if (from || to) filter[f.key] = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
      continue;
    }
    const v = get(f.key).trim().slice(0, 100);
    if (!v) continue;
    if (f.kind === "bool") filter[f.key] = v === "yes" ? true : { $ne: true };
    else if (f.options) {
      if (f.options.includes(v)) filter[f.key] = f.key === "rating" ? Number(v) : v;
    } else if (f.kind === "ref") filter[f.key] = v;
    else filter[f.key] = { $regex: escapeRegex(v) };
  }
  return filter;
}
