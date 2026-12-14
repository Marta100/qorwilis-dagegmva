import ka from "./ka";
import en from "./en";
import ru from "./ru";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "../config";

export type Dict = typeof ka;
export const DICTS: Record<Locale, Dict> = { ka, en, ru };
export const LOCALE_COOKIE = "lang";

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as string[]).includes(v);
}

/** Replaces {placeholders} in a translated string. */
export function fmt(str: string, vars: Record<string, string | number>) {
  return str.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export const DATE_LOCALES: Record<Locale, string> = { ka: "ka-GE", en: "en-GB", ru: "ru-RU" };

export function formatDate(d: Date | string | undefined | null, locale: Locale, withYear = true) {
  if (!d) return "";
  return new Date(d).toLocaleDateString(DATE_LOCALES[locale], {
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "Asia/Tbilisi",
  });
}

export { DEFAULT_LOCALE };
