// Central app configuration. Change the brand name, plans and categories here.
export const BRAND = {
  name: "გვეწვიე",
  domain: "gvewvie.ge",
};

export type Locale = "ka" | "en";
export const LOCALES: Locale[] = ["ka", "en"];
export const DEFAULT_LOCALE: Locale = "ka";

export type L10n = { ka: string; en?: string };

export function pick(text: L10n | undefined | null, locale: Locale): string {
  if (!text) return "";
  return text[locale] || text.ka || text.en || "";
}

// ---------- Plans (per event, one-time payment) ----------
export type PlanId = "free" | "p100" | "p250" | "unlimited";

/** limit = number of guests (people in "attending" answers). pro = album, video, reminders. */
export const PLANS: Record<PlanId, { limit: number; pro: boolean; price: number }> = {
  free: { limit: 30, pro: false, price: 0 },
  p100: { limit: 100, pro: true, price: 49 },
  p250: { limit: 250, pro: true, price: 89 },
  unlimited: { limit: Number.POSITIVE_INFINITY, pro: true, price: 129 },
};
export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

/** Testing mode: every event, free included, gets the top plan's features (album, video, reminders,
 *  no guest limit). On unless TEST_UNLOCK_ALL_FEATURES=false; set that to restore paid gating.
 *  Plans and prices stay as they are; only feature checks go through planFeatures(). */
export const TEST_UNLOCK_ALL_FEATURES = process.env.TEST_UNLOCK_ALL_FEATURES !== "false";
export const planFeatures = (plan: PlanId) => (TEST_UNLOCK_ALL_FEATURES ? PLANS.unlimited : PLANS[plan]);

/** Vendor listing plans. Basic: the first freeSlots businesses per category are free for 1 year,
 *  then pricePerMonth once a category's free places are taken (shown in the business modal; adjust here). */
export const LISTING = {
  free: { price: 0, freeSlots: 10, pricePerMonth: 19 },
  featured: { pricePerMonth: 39 },
};

// ---------- Events ----------
export const EVENT_TYPES = ["wedding", "birthday", "christening", "engagement", "corporate", "other"] as const;
export type EventType = (typeof EVENT_TYPES)[number];
export const EVENT_ICONS: Record<EventType, string> = {
  wedding: "💍",
  birthday: "🎂",
  christening: "🕊️",
  engagement: "💐",
  corporate: "🥂",
  other: "🎉",
};

/** Invitation designs. A new one needs: colours in theme.ts, a .tpl-* block in globals.css, a motif in ornament.tsx, a name in both languages. */
export const TEMPLATES = ["classic", "georgian", "floral", "kids", "minimal", "royal", "burgundy", "modern", "pastel", "noir", "sky", "seasonal"] as const;
export type TemplateId = (typeof TEMPLATES)[number];
/** The designs offered for each event type, in the order shown. "classic" must be in every list: it is the fallback. */
export const TEMPLATES_BY_TYPE: Record<EventType, TemplateId[]> = {
  wedding: ["georgian", "classic", "floral", "minimal", "royal", "burgundy", "modern", "pastel"],
  christening: ["sky", "pastel", "classic", "georgian", "floral", "minimal", "seasonal", "kids"],
  birthday: ["kids", "pastel", "modern", "floral", "classic", "noir", "seasonal", "georgian"],
  engagement: ["floral", "pastel", "burgundy", "classic", "minimal", "royal", "modern", "georgian"],
  corporate: ["noir", "modern", "minimal", "classic", "burgundy", "royal", "georgian", "seasonal"],
  other: ["seasonal", "modern", "classic", "minimal", "floral", "georgian", "kids", "noir"],
};

/** Every age group ever stored. Weddings use their own set (under 6 takes no seat); other events keep the original one. */
export const AGE_GROUPS = ["adult", "child0_3", "child4_10", "teen11", "under6", "child6_10"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];
export const KID_GROUPS: AgeGroup[] = ["child0_3", "child4_10", "under6", "child6_10"];
/** Wedding guests under 6 sit with their parents: not counted in headcount, plan limit or package seats. */
export const NO_SEAT: AgeGroup = "under6";

/** Christenings and engagements: wedding age groups, under-6s take no paid package seat (plan limit unchanged). */
export const pkgUnder6 = (type: string) => type === "christening" || type === "engagement";

/** Age choices offered for an event. Adults-only weddings offer none: everyone is an adult.
 *  pkgUnder6 types use the wedding set too (see guestStats). */
export function ageGroupsFor(type: string, adultsOnly?: boolean): AgeGroup[] {
  if (type === "corporate") return ["adult"]; // employees only, no age choice
  if (type !== "wedding" && !pkgUnder6(type)) return ["adult", "child0_3", "child4_10", "teen11"];
  return adultsOnly ? ["adult"] : ["adult", "teen11", "child6_10", "under6"];
}

/** Personal video on the invitation (engagement / proposal clip). Checked in the browser before upload. */
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"] as const;
export const MAX_VIDEO_MB = 50;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export const RSVP_STATUSES = ["yes", "no"] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];
/** Host-side statuses: a guest the host listed who hasn't answered yet is "pending". Guests only answer yes/no. */
export const GUEST_STATUSES = ["yes", "no", "pending"] as const;
export type GuestStatus = (typeof GUEST_STATUSES)[number];

export const MAX_EXTRA_GUESTS = 5;

export const BANKS = ["tbc", "bog", "liberty", "other"] as const;
export type BankId = (typeof BANKS)[number];

// ---------- Places ----------
export const CITIES: { id: string; name: L10n }[] = [
  { id: "tbilisi", name: { ka: "თბილისი", en: "Tbilisi" } },
  { id: "batumi", name: { ka: "ბათუმი", en: "Batumi" } },
  { id: "kutaisi", name: { ka: "ქუთაისი", en: "Kutaisi" } },
  { id: "rustavi", name: { ka: "რუსთავი", en: "Rustavi" } },
  { id: "mtskheta", name: { ka: "მცხეთა", en: "Mtskheta" } },
  { id: "kakheti", name: { ka: "კახეთი", en: "Kakheti" } },
  { id: "gori", name: { ka: "გორი", en: "Gori" } },
  { id: "zugdidi", name: { ka: "ზუგდიდი", en: "Zugdidi" } },
  { id: "borjomi", name: { ka: "ბორჯომი", en: "Borjomi" } },
  { id: "other", name: { ka: "სხვა", en: "Other" } },
];

// ---------- Vendor categories (seed defaults; admin can add more) ----------
export const DEFAULT_CATEGORIES: { slug: string; icon: string; name: L10n }[] = [
  { slug: "venues", icon: "🍷", name: { ka: "რესტორნები და დარბაზები", en: "Restaurants & venues" } },
  { slug: "kids", icon: "🎈", name: { ka: "ბავშვთა გასართობი ცენტრები", en: "Kids entertainment centers" } },
  { slug: "flowers", icon: "💐", name: { ka: "ყვავილების მაღაზიები და დეკორი", en: "Flowers & decor" } },
  { slug: "handmade", icon: "🕯️", name: { ka: "ხელნაკეთი სანთლები და საქორწილო აქსესუარები", en: "Handmade candles & wedding accessories" } },
  { slug: "bridal", icon: "👰", name: { ka: "საქორწილო კაბების მაღაზიები", en: "Bridal & wedding dress shops" } },
  { slug: "beauty", icon: "💄", name: { ka: "სილამაზის სალონები", en: "Beauty salons" } },
  { slug: "photo", icon: "📷", name: { ka: "ფოტო და ვიდეო", en: "Photo & video" } },
];

// Where hosts and vendors pay for paid plans (manual bank transfer in the MVP).
export const PLATFORM_BANK = {
  iban: process.env.PLATFORM_IBAN || "GE00TB0000000000000000",
  holder: process.env.PLATFORM_ACCOUNT_HOLDER || "Gvewvie LLC",
  bank: process.env.PLATFORM_BANK_NAME || "TBC Bank",
};
