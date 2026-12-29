import "server-only";
import { planLabel } from "@/components/pricing-cards";
import { ADMIN, getPath, type AdminCollection, type AdminField } from "./admin-schema";
import { recordVersion, refOptions, type AdminDoc, type RefOption } from "./adminService";
import { CITIES, PLAN_IDS, pick, type Locale } from "./config";
import { toInputs } from "./event-utils";
import type { Dict } from "./i18n";

export const fieldLabel = (t: Dict, key: string) => t.admin.fields[key as keyof Dict["admin"]["fields"]] ?? key;

/** What a stored choice is called on screen. */
export function optionLabel(t: Dict, locale: Locale, name: AdminCollection, key: string, value: string): string {
  const a = t.admin;
  const words: Record<string, Record<string, string>> = {
    role: a.roles, status: name === "vendors" ? a.vendorStatuses : t.statuses, type: t.eventTypes, ageGroup: t.ageGroups, template: t.event.templates,
    "gift.bank": t.banks, source: a.sources, "package.mode": a.modes,
    plan: Object.fromEntries(PLAN_IDS.map((p) => [p, planLabel(t, p)])),
    city: Object.fromEntries(CITIES.map((c) => [c.id, pick(c.name, locale)])),
    rating: Object.fromEntries(["1", "2", "3", "4", "5"].map((n) => [n, `${n}/5`])),
  };
  return words[key]?.[value] ?? value;
}

/** Choices for every field that points to another collection. */
export async function loadRefs(name: AdminCollection, locale: Locale, docs: AdminDoc[] = []) {
  const fields = ADMIN[name].fields.filter((f) => f.ref);
  const used = (ref: string) => fields.filter((f) => f.ref === ref).flatMap((f) => docs.flatMap((d) => (d[f.key] ?? []) as string | string[]));
  const refs = [...new Set(fields.map((f) => f.ref!))];
  return new Map(await Promise.all(refs.map(async (ref) => [ref as string, await refOptions(ref, locale, used(ref))] as const)));
}
export type Refs = Map<string, RefOption[]>;

/** A field as the form needs it: plain data with its texts, safe to send to the browser. */
export interface FormSpec {
  key: string;
  label: string;
  kind: AdminField["kind"];
  required?: boolean;
  min?: number;
  max?: number;
  int?: boolean;
  ids?: boolean;
  options?: { value: string; label: string }[];
  sub?: FormSpec[];
}

export function formSpec(t: Dict, locale: Locale, name: AdminCollection, refs: Refs, f: AdminField, current?: unknown): FormSpec {
  const options = f.options?.map((value) => ({ value, label: optionLabel(t, locale, name, f.key, value) }))
    ?? (f.ref && refs.get(f.ref)?.filter((o) => !f.refRole || o.role === f.refRole || o.value === current).map(({ value, label }) => ({ value, label })));
  return {
    key: f.key, label: fieldLabel(t, f.key), kind: f.kind, required: f.required, min: f.min, max: f.max, int: f.int, ids: f.ids, options,
    sub: f.sub?.map((s) => formSpec(t, locale, name, refs, s)),
  };
}

/** What to call a record in headings and questions. */
export function recordTitle({ t, refs }: { t: Dict; refs: Refs }, d: AdminDoc): string {
  const ref = (key: string, name: string) => refs.get(name)?.find((o) => o.value === d[key])?.label;
  const name = d.name && typeof d.name === "object" ? (d.name as { ka: string }).ka : d.name;
  return String(d.title || name || d.uploaderName || (d.vendor ? `${ref("vendor", "vendors") ?? ""} · ${d.rating}/5` : "") || (d.url && `${t.admin.fields.url} · ${ref("event", "events") ?? ""}`) || d._id);
}

/** Loads a record's edit form; `doc` null = a new one. */
export async function loadForm(t: Dict, locale: Locale, name: AdminCollection, doc: AdminDoc | null) {
  const refs = await loadRefs(name, locale, doc ? [doc] : []);
  const fields = ADMIN[name].fields.filter((f) => f.kind !== "readonly" && !(doc && f.createOnly));
  const value = (f: AdminField) => {
    if (f.kind === "password") return "";
    const v = doc ? getPath(doc, f.key) : f.start;
    if (f.kind === "bool") return f.defaultOn ? v !== false : !!v;
    if (f.kind === "datetime" && v) return Object.values(toInputs(v as string)).join("T");
    return v ?? null;
  };
  return {
    refs,
    version: doc && recordVersion(name, doc),
    specs: fields.map((f) => formSpec(t, locale, name, refs, f, doc?.[f.key])),
    values: Object.fromEntries(fields.map((f) => [f.key, value(f)])),
  };
}
