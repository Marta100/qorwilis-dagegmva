// Central app configuration. Change the brand name, plans and categories here.
export const BRAND = {
  name: "გვეწვიე",
  domain: "gvewvie.ge",
};

export type Locale = "ka" | "en" | "ru";
export const LOCALES: Locale[] = ["ka", "en", "ru"];
export const DEFAULT_LOCALE: Locale = "ka";

export type L10n = { ka: string; en?: string; ru?: string };

export function pick(text: L10n | undefined | null, locale: Locale): string {
  if (!text) return "";
  return text[locale] || text.ka || text.en || text.ru || "";
}

// ---------- Plans (per event, one-time payment) ----------
export type PlanId = "free" | "p100" | "p250" | "unlimited";

/** limit = number of guests (people in "attending" + "maybe" answers). pro = album, video, reminders. */
export const PLANS: Record<PlanId, { limit: number; pro: boolean; price: number }> = {
  free: { limit: 30, pro: false, price: 0 },
  p100: { limit: 100, pro: true, price: 49 },
  p250: { limit: 250, pro: true, price: 89 },
  unlimited: { limit: Number.POSITIVE_INFINITY, pro: true, price: 129 },
};
export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

/** Vendor listing plans. */
export const LISTING = {
  free: { price: 0 },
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

export const TEMPLATES = ["classic", "georgian", "floral", "kids"] as const;
export type TemplateId = (typeof TEMPLATES)[number];

export const AGE_GROUPS = ["adult", "child0_3", "child4_10", "teen11"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];
export const KID_GROUPS: AgeGroup[] = ["child0_3", "child4_10"];

export const RSVP_STATUSES = ["yes", "maybe", "no"] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];

export const MAX_EXTRA_GUESTS = 5;

export const BANKS = ["tbc", "bog", "liberty", "other"] as const;
export type BankId = (typeof BANKS)[number];

// ---------- Places ----------
export const CITIES: { id: string; name: L10n }[] = [
  { id: "tbilisi", name: { ka: "თბილისი", en: "Tbilisi", ru: "Тбилиси" } },
  { id: "batumi", name: { ka: "ბათუმი", en: "Batumi", ru: "Батуми" } },
  { id: "kutaisi", name: { ka: "ქუთაისი", en: "Kutaisi", ru: "Кутаиси" } },
  { id: "rustavi", name: { ka: "რუსთავი", en: "Rustavi", ru: "Рустави" } },
  { id: "mtskheta", name: { ka: "მცხეთა", en: "Mtskheta", ru: "Мцхета" } },
  { id: "kakheti", name: { ka: "კახეთი", en: "Kakheti", ru: "Кахетия" } },
  { id: "gori", name: { ka: "გორი", en: "Gori", ru: "Гори" } },
  { id: "zugdidi", name: { ka: "ზუგდიდი", en: "Zugdidi", ru: "Зугдиди" } },
  { id: "borjomi", name: { ka: "ბორჯომი", en: "Borjomi", ru: "Боржоми" } },
  { id: "other", name: { ka: "სხვა", en: "Other", ru: "Другое" } },
];

// ---------- Vendor categories (seed defaults; admin can add more) ----------
export const DEFAULT_CATEGORIES: { slug: string; icon: string; name: L10n }[] = [
  { slug: "venues", icon: "🍷", name: { ka: "რესტორნები და დარბაზები", en: "Restaurants & venues", ru: "Рестораны и залы" } },
  { slug: "kids", icon: "🎈", name: { ka: "ბავშვთა გასართობი ცენტრები", en: "Kids entertainment centers", ru: "Детские развлекательные центры" } },
  { slug: "flowers", icon: "💐", name: { ka: "ყვავილების მაღაზიები და დეკორი", en: "Flowers & decor", ru: "Цветы и декор" } },
  { slug: "handmade", icon: "🕯️", name: { ka: "ხელნაკეთი სანთლები და საქორწილო აქსესუარები", en: "Handmade candles & wedding accessories", ru: "Свечи ручной работы и свадебные аксессуары" } },
  { slug: "bridal", icon: "👰", name: { ka: "საქორწილო კაბების მაღაზიები", en: "Bridal & wedding dress shops", ru: "Свадебные салоны" } },
  { slug: "beauty", icon: "💄", name: { ka: "სილამაზის სალონები", en: "Beauty salons", ru: "Салоны красоты" } },
  { slug: "photo", icon: "📷", name: { ka: "ფოტო და ვიდეო", en: "Photo & video", ru: "Фото и видео" } },
];

// Where hosts and vendors pay for paid plans (manual bank transfer in the MVP).
export const PLATFORM_BANK = {
  iban: process.env.PLATFORM_IBAN || "GE00TB0000000000000000",
  holder: process.env.PLATFORM_ACCOUNT_HOLDER || "Gvewvie LLC",
  bank: process.env.PLATFORM_BANK_NAME || "TBC Bank",
};
