import type { Dict } from "./i18n";
import { DATE_LOCALES } from "./i18n";
import type { Locale } from "./config";
import type { CoverCrop, EventDoc } from "./data/types";

/** Gift fund title: custom one, else "honeymoon fund" for weddings and "gift fund" for others. */
export function fundTitle(e: Pick<EventDoc, "type" | "gift">, t: Dict) {
  return e.gift.title || (e.type === "wedding" ? t.invite.fundWedding : t.invite.fundOther);
}

const KA_WEEKDAYS = ["კვირა", "ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი", "შაბათი"];
const KA_MONTHS = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];

/**
 * Event date in words and 24-hour time, in Tbilisi time (UTC+4, no daylight saving).
 * Georgian is spelled out by hand: some browsers and WebViews ship no Georgian locale data,
 * which printed English and made server and client disagree.
 */
export function formatEventDate(iso: string, locale: Locale) {
  const d = new Date(new Date(iso).getTime() + 4 * 3_600_000);
  const time = d.toISOString().slice(11, 16);
  const date =
    locale === "ka"
      ? `${KA_WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${KA_MONTHS[d.getUTCMonth()]}, ${d.getUTCFullYear()}`
      : d.toLocaleDateString(DATE_LOCALES[locale], { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return { date, time };
}

/** "2027-06-12" / "15:00" in Tbilisi time, for form inputs. */
export function toInputs(iso: string | undefined) {
  if (!iso) return { date: "", time: "" };
  const d = new Date(new Date(iso).getTime() + 4 * 3_600_000);
  return { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 16) };
}

/** "18:00", "18.00", "1800", "9:30", "9" → "HH:MM" (24-hour); "" when it isn't a time of day. */
export function normTime(s: string | undefined) {
  const m = /^\s*(\d{1,2})(?:\s*[:.h\-\s]\s*(\d{1,2})|(\d{2}))?\s*$/.exec(s ?? "");
  if (!m) return "";
  const h = Number(m[1]), min = Number(m[2] ?? m[3] ?? 0);
  return h < 24 && min < 60 ? `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}` : "";
}

export function daysUntil(iso: string, now: number) {
  return Math.ceil((new Date(iso).getTime() - now) / 86_400_000);
}

export function youtubeId(url?: string) {
  if (!url) return null;
  const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/.exec(url);
  return m?.[1] ?? null;
}

export function googleCalendarUrl(e: Pick<EventDoc, "title" | "date" | "locationName" | "address">) {
  const start = new Date(e.date);
  const end = new Date(start.getTime() + 5 * 3_600_000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${f(start)}/${f(end)}`,
    location: [e.locationName, e.address].filter(Boolean).join(", "),
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

export function mapLink(e: Pick<EventDoc, "mapUrl" | "address" | "locationName">) {
  if (e.mapUrl) return e.mapUrl;
  const q = [e.locationName, e.address].filter(Boolean).join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

/** "02.12.2026 20:55" in Tbilisi time. Numeric on purpose: same output on server and in every browser. */
export function stamp(iso: string | Date) {
  return new Date(iso)
    .toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tbilisi" })
    .replace(/\//g, ".")
    .replace(",", "");
}

/** Demo events ship a drawn placeholder cover (/mock/event-*.svg); treat it as "no cover yet". */
/** Matches the old fixed framing (centered, upper third), so covers saved before the framer look the same. */
export const DEFAULT_COVER_CROP: CoverCrop = { x: 50, y: 30, scale: 1, rotate: 0 };

export const realCover = (url?: string) => (url && !url.startsWith("/mock/event-") ? url : undefined);

/** An uploaded clip (ours or on Cloudinary), as opposed to a YouTube link. */
export const isVideoFile = (url?: string) => !!url && (/^\/files\/[a-z0-9-]+\.(mp4|webm|mov)$/i.test(url) || /^https:\/\/res\.cloudinary\.com\/[\w-]+\/video\/upload\//.test(url));

/** Cloudinary converts on delivery (e.g. an iPhone .mov to a format every browser plays). */
export const videoSrc = (url: string) => url.replace("/video/upload/", "/video/upload/f_auto,q_auto/");
