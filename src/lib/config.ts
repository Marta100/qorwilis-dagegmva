// Central app configuration. Change the brand name here.
export const BRAND = {
  name: "Kulaba",
  domain: "kulaba.ge",
};

export type Locale = "ka" | "en" | "ru";
export const LOCALES: Locale[] = ["ka", "en", "ru"];
export const DEFAULT_LOCALE: Locale = "ka";

export type L10n = { ka: string; en?: string; ru?: string };

export function pick(text: L10n | undefined | null, locale: Locale): string {
  if (!text) return "";
  return text[locale] || text.ka || text.en || text.ru || "";
}

export type PlanId = "free" | "p100" | "p250" | "unlimited";

export const PLANS: Record<PlanId, { limit: number; video: boolean; price: number }> = {
  free: { limit: 20, video: false, price: 0 },
  p100: { limit: 100, video: true, price: 49 },
  p250: { limit: 250, video: true, price: 89 },
  unlimited: { limit: Number.POSITIVE_INFINITY, video: true, price: 129 },
};
export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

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
  { id: "poti", name: { ka: "ფოთი", en: "Poti", ru: "Поти" } },
  { id: "other", name: { ka: "სხვა", en: "Other", ru: "Другое" } },
];

export const TEMPLATES = ["classic", "georgian", "floral"] as const;
export type TemplateId = (typeof TEMPLATES)[number];

// Default categories, used by the seed script. Admin can add more.
export const DEFAULT_CATEGORIES: { slug: string; icon: string; name: L10n }[] = [
  { slug: "restaurants", icon: "🍷", name: { ka: "რესტორნები და მარნები", en: "Restaurants & halls", ru: "Рестораны и залы" } },
  { slug: "salons", icon: "💄", name: { ka: "სილამაზის სალონები", en: "Beauty salons", ru: "Салоны красоты" } },
  { slug: "flowers", icon: "💐", name: { ka: "ყვავილების მაღაზიები", en: "Flower shops", ru: "Цветочные магазины" } },
  { slug: "candles", icon: "🕯️", name: { ka: "ხელნაკეთი სანთლები", en: "Handmade candles", ru: "Свечи ручной работы" } },
  { slug: "crowns", icon: "👑", name: { ka: "ხელნაკეთი გვირგვინები", en: "Handmade crowns", ru: "Венцы ручной работы" } },
  { slug: "photographers", icon: "📷", name: { ka: "ფოტოგრაფები", en: "Photographers", ru: "Фотографы" } },
  { slug: "videographers", icon: "🎥", name: { ka: "ვიდეოგრაფები", en: "Videographers", ru: "Видеографы" } },
  { slug: "civil-venues", icon: "📜", name: { ka: "ხელმოწერის ადგილები", en: "Civil ceremony venues", ru: "Места регистрации" } },
  { slug: "photo-locations", icon: "🏞️", name: { ka: "ფოტოსესიის ლოკაციები", en: "Photo-shoot locations", ru: "Локации для фотосессии" } },
  { slug: "music", icon: "🎻", name: { ka: "მუსიკა და ანსამბლები", en: "Music & bands", ru: "Музыка и ансамбли" } },
  { slug: "attire", icon: "👗", name: { ka: "კაბები და კოსტიუმები", en: "Dresses & suits", ru: "Платья и костюмы" } },
  { slug: "cakes", icon: "🎂", name: { ka: "ტორტები", en: "Cakes", ru: "Торты" } },
  { slug: "decor", icon: "✨", name: { ka: "დეკორი", en: "Decor", ru: "Декор" } },
];

// Where couples pay for premium plans (manual bank transfer in the MVP).
export const PLATFORM_BANK = {
  iban: process.env.PLATFORM_IBAN || "GE00XX0000000000000000",
  holder: process.env.PLATFORM_ACCOUNT_HOLDER || "Kulaba LLC",
  bank: process.env.PLATFORM_BANK_NAME || "TBC Bank",
};
