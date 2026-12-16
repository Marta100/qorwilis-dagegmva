/**
 * npm run seed → rebuilds data/data.json from scratch with Georgian mock data, and draws the mock
 * cover images in public/mock/. Everything you added while testing is replaced.
 *
 * Mock accounts end in @gvewvie.test and use DEMO_PASSWORD below (test values only).
 * There is no admin user in the file: admin signs in with ADMIN_EMAIL / ADMIN_PASSWORD from the environment.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { DEFAULT_CATEGORIES, type AgeGroup, type L10n, type RsvpStatus } from "../src/lib/config";
import { defaultBudget, defaultChecklist } from "../src/lib/defaults";
import type { CategoryDoc, EventDoc, PhotoDoc, ReviewDoc, RsvpDoc, UserDoc, VendorDoc, VendorService } from "../src/lib/data/types";

const DEMO_PASSWORD = "demo-password-2026";

// Stable ids so demo links keep working after re-seeding.
const id = (prefix: string, n: number) => (prefix + n.toString(16)).padStart(24, "0").slice(-24);
export const DEMO_WEDDING_ID = "6c0000000000000000000001";
export const DEMO_BIRTHDAY_ID = "6c0000000000000000000002";
export const DEMO_CORPORATE_ID = "6c0000000000000000000003";

const daysAgo = (d: number, h = 12) => new Date(Date.now() - d * 86_400_000 + h * 3_600_000).toISOString();

// ---------- Mock images (SVG, no external hosting needed) ----------
const PALETTES = [
  ["#f3e3c3", "#c9a46a"], ["#e8d5c4", "#b9785a"], ["#dfe6d6", "#7f9a77"], ["#f4dcd6", "#c47a6a"],
  ["#efe6d8", "#a98c5d"], ["#e6e0ef", "#8f7fb0"], ["#f6e7cf", "#d39b5a"], ["#dce8e4", "#6f978c"],
];
function coverSvg(icon: string, title: string, p: number, variant: number) {
  const [a, b] = PALETTES[p % PALETTES.length];
  const cx = [160, 620, 400][variant % 3];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" width="800" height="520">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<pattern id="d" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#fff" opacity=".35"/></pattern></defs>
<rect width="800" height="520" fill="url(#g)"/><rect width="800" height="520" fill="url(#d)"/>
<circle cx="${cx}" cy="${120 + variant * 60}" r="190" fill="#fff" opacity=".18"/><circle cx="${800 - cx}" cy="430" r="140" fill="#fff" opacity=".14"/>
<text x="400" y="${variant === 0 ? 290 : 300}" font-size="${variant === 0 ? 150 : 170}" text-anchor="middle" dominant-baseline="middle">${icon}</text>
${variant === 0 ? `<text x="400" y="440" font-family="Georgia,serif" font-size="30" fill="#fff" text-anchor="middle" opacity=".9">${title}</text>` : ""}
</svg>`;
}

// ---------- Vendors ----------
type DemoVendor = {
  name: string; category: string; city: string; priceFrom: number; priceTo: number; capacity?: number; featured?: boolean;
  short: L10n; description: L10n; services: VendorService[]; icon: string; address: string;
  /** Icons for extra gallery pictures (e.g. a dress collection); default: two variants of the main icon. */
  gallery?: string[];
};

const s = (ka: string, en: string, ru: string): L10n => ({ ka, en, ru });

const VENDORS: DemoVendor[] = [
  { name: "მარანი „ძველი ვაზი“", category: "venues", city: "kakheti", priceFrom: 55, priceTo: 90, capacity: 300, featured: true, icon: "🍷", address: "თელავი, ჭავჭავაძის ქ. 12",
    short: s("ღია ეზო ვენახის ხედით და ქართული სუფრა.", "Open courtyard with vineyard views and a Georgian feast.", "Открытый двор с видом на виноградник и грузинское застолье."),
    description: s("ტრადიციული მარანი კახეთის გულში: 300 სტუმრამდე ღია ეზოში, საკუთარი ღვინო, ცოცხალი მუსიკის სცენა და ცალკე ოთახი პატარძლისთვის.", "A traditional wine cellar in the heart of Kakheti: up to 300 guests in the open courtyard, house wine, a live music stage and a bridal room.", "Традиционный марани в сердце Кахетии: до 300 гостей во дворе, домашнее вино, сцена для живой музыки и комната для невесты."),
    services: [{ name: "საქორწილო მენიუ (1 სტუმარი)", price: 75 }, { name: "ბავშვის მენიუ", price: 30 }, { name: "ეზოს დეკორი", price: 1200 }] },
  { name: "რესტორანი „მტკვრის ნაპირი“", category: "venues", city: "tbilisi", priceFrom: 70, priceTo: 120, capacity: 450, featured: true, icon: "🥂", address: "თბილისი, აღმაშენებლის გამზ. 140",
    short: s("ორი დარბაზი და ტერასა მდინარის ხედით.", "Two halls and a riverside terrace.", "Два зала и терраса у реки."),
    description: s("თანამედროვე რესტორანი 450 სტუმრამდე. საქორწილო და საიუბილეო პაკეტები, პარკინგი 80 მანქანაზე.", "A modern restaurant for up to 450 guests. Wedding and anniversary packages, parking for 80 cars.", "Современный ресторан до 450 гостей. Свадебные и юбилейные пакеты, парковка на 80 машин."),
    services: [{ name: "პაკეტი „კლასიკი“ (1 სტუმარი)", price: 80 }, { name: "პაკეტი „პრემიუმი“ (1 სტუმარი)", price: 115 }, { name: "ბავშვის მენიუ", price: 35 }] },
  { name: "საბანკეტო დარბაზი „ტალღა“", category: "venues", city: "batumi", priceFrom: 60, priceTo: 95, capacity: 250, icon: "🌊", address: "ბათუმი, ბულვარი, ზღვისპირა ქ. 3",
    short: s("ქორწილი ზღვის პირას, მზის ჩასვლის ფოტოებით.", "A seaside celebration with sunset photos.", "Праздник у моря с фото на закате."),
    description: s("ზღვისპირა დარბაზი ბათუმში: ტერასა, ცოცხალი მუსიკა და მზის ჩასვლის ფოტოზონა.", "A seaside hall in Batumi: terrace, live music and a sunset photo spot.", "Зал на берегу моря в Батуми: терраса, живая музыка и фотозона на закате."),
    services: [{ name: "საბანკეტო მენიუ (1 სტუმარი)", price: 70 }, { name: "ტერასის ქირა", price: 800 }] },
  { name: "გასართობი ცენტრი „ჯუნგლი“", category: "kids", city: "tbilisi", priceFrom: 450, priceTo: 900, capacity: 40, featured: true, icon: "🦁", address: "თბილისი, ვაჟა-ფშაველას გამზ. 71",
    short: s("ბატუტები, ლაბირინთი და ანიმატორები 3-12 წლის ბავშვებისთვის.", "Trampolines, a maze and animators for kids aged 3-12.", "Батуты, лабиринт и аниматоры для детей 3-12 лет."),
    description: s("დაბადების დღის პაკეტი მოიცავს 2 საათს სათამაშო ზონაში, ცალკე ოთახს, ანიმატორს და ბავშვის მენიუს. პაკეტში შედის 20 ბავშვი.", "The birthday package includes 2 hours in the play zone, a private room, an animator and a kids' menu. 20 children included.", "Пакет на день рождения: 2 часа в игровой зоне, отдельная комната, аниматор и детское меню. Включено 20 детей."),
    services: [{ name: "პაკეტი „ჯუნგლი“ (20 ბავშვამდე)", price: 650 }, { name: "დამატებითი ბავშვი", price: 25 }, { name: "დამატებითი უფროსი", price: 15 }, { name: "შოუ „მეცნიერი“", price: 180 }] },
  { name: "ბავშვთა კლუბი „ცისარტყელა“", category: "kids", city: "rustavi", priceFrom: 350, priceTo: 700, capacity: 30, icon: "🌈", address: "რუსთავი, მეგობრობის გამზ. 9",
    short: s("მშვიდი და ფერადი სივრცე პატარებისთვის, 1-7 წლამდე.", "A calm, colorful space for little ones aged 1-7.", "Спокойное яркое пространство для малышей 1-7 лет."),
    description: s("რბილი სათამაშო ზონა, აქვა-გრიმი, ბუშტების შოუ და ტორტის მაგიდა.", "Soft play zone, face painting, a balloon show and a cake table.", "Мягкая игровая зона, аквагрим, шоу шаров и стол для торта."),
    services: [{ name: "დაბადების დღე (15 ბავშვამდე)", price: 400 }, { name: "აქვა-გრიმი", price: 80 }, { name: "ბუშტების შოუ", price: 120 }] },
  { name: "ბოულინგ-ცენტრი „სტრაიკი“", category: "kids", city: "kutaisi", priceFrom: 300, priceTo: 600, capacity: 50, icon: "🎳", address: "ქუთაისი, რუსთაველის ქ. 22",
    short: s("ბოულინგი და VR თამაშები მოზარდებისთვის.", "Bowling and VR games for teens.", "Боулинг и VR-игры для подростков."),
    description: s("იდეალურია 8-16 წლის ბავშვების დაბადების დღისთვის: 2 ბილიკი, VR ზონა და პიცა.", "Perfect for birthdays for ages 8-16: 2 lanes, a VR zone and pizza.", "Идеально для дней рождения 8-16 лет: 2 дорожки, VR-зона и пицца."),
    services: [{ name: "ბილიკი 1 საათი", price: 60 }, { name: "VR სესია (1 ბავშვი)", price: 15 }, { name: "პიცა-პაკეტი (10 ბავშვი)", price: 120 }] },
  { name: "ყვავილები „იასამანი“", category: "flowers", city: "tbilisi", priceFrom: 90, priceTo: 3500, featured: true, icon: "💐", address: "თბილისი, ჭავჭავაძის გამზ. 33",
    short: s("პატარძლის თაიგულები, სუფრის კომპოზიციები და თაღები.", "Bridal bouquets, table arrangements and arches.", "Букеты невесты, композиции и арки."),
    description: s("ვქმნით სრულ ფლორისტულ კონცეფციას: თაიგული, ბუტონიერები, სუფრა და ცერემონიის თაღი.", "We create the full floral concept: bouquet, boutonnieres, tables and the ceremony arch.", "Создаём полную флористическую концепцию: букет, бутоньерки, столы и арку."),
    services: [{ name: "პატარძლის თაიგული", price: 180 }, { name: "სუფრის კომპოზიცია", price: 90 }, { name: "ცერემონიის თაღი", price: 1200 }] },
  { name: "დეკორის სტუდია „სუფრა“", category: "flowers", city: "tbilisi", priceFrom: 400, priceTo: 6000, icon: "✨", address: "თბილისი, წერეთლის გამზ. 116",
    short: s("დარბაზის მორთვა, განათება და ბუშტების კომპოზიციები.", "Hall decoration, lighting and balloon installations.", "Оформление зала, свет и композиции из шаров."),
    description: s("ქორწილის, ნათლობისა და ბავშვის დაბადების დღის დეკორი ერთი გუნდისგან.", "Decor for weddings, christenings and kids' birthdays from one team.", "Декор для свадеб, крестин и детских дней рождения от одной команды."),
    services: [{ name: "ბუშტების კედელი", price: 350 }, { name: "ფოტოზონა", price: 600 }, { name: "დარბაზის სრული დეკორი", price: 2500 }] },
  { name: "ხელნაკეთი სანთლები „ცვილი“", category: "handmade", city: "mtskheta", priceFrom: 35, priceTo: 220, icon: "🕯️", address: "მცხეთა, არაგვის ქ. 5",
    short: s("ჯვრისწერისა და ნათლობის სანთლები ბუნებრივი ცვილისგან.", "Ceremony and christening candles of natural beeswax.", "Свечи для венчания и крестин из натурального воска."),
    description: s("თითოეული სანთელი ხელით იქმნება და იმკობა ქართული ორნამენტით. შესაძლებელია სახელების ამოტვიფრა.", "Each candle is handmade and decorated with Georgian ornament. Names can be engraved.", "Каждая свеча делается вручную с грузинским орнаментом. Возможна гравировка имён."),
    services: [{ name: "ჯვრისწერის სანთლების წყვილი", price: 120 }, { name: "ნათლობის სანთელი", price: 60 }, { name: "სახელის ამოტვიფრა", price: 25 }] },
  { name: "გვირგვინები „ოქროს ძაფი“", category: "handmade", city: "tbilisi", priceFrom: 120, priceTo: 600, featured: true, icon: "👑", address: "თბილისი, ლესელიძის ქ. 18",
    short: s("ჯვრისწერის გვირგვინები მინანქრით და ქართული ორნამენტით.", "Wedding crowns with enamel and Georgian ornament.", "Венчальные венцы с эмалью и орнаментом."),
    description: s("ხელნაკეთი გვირგვინები, ბეჭდის ბალიშები და საქორწილო აქსესუარები. ქირაც და ყიდვაც.", "Handmade crowns, ring pillows and wedding accessories. Rent or buy.", "Венцы ручной работы, подушечки для колец и аксессуары. Аренда и покупка."),
    services: [{ name: "გვირგვინების ქირა", price: 120 }, { name: "გვირგვინების შეძენა", price: 480 }, { name: "ბეჭდის ბალიში", price: 45 }] },
  { name: "სახელოსნო „ბეჭდის ბალიში“", category: "handmade", city: "kutaisi", priceFrom: 25, priceTo: 150, icon: "🎀", address: "ქუთაისი, წერეთლის ქ. 4",
    short: s("ხელნაკეთი საჩუქრები სტუმრებისთვის და მეჯვარეებისთვის.", "Handmade favors for guests and the mejvare.", "Подарки ручной работы для гостей и меджваре."),
    description: s("ჩურჩხელის ყუთები, თაფლის ქილები და პერსონალიზებული ბარათები სტუმრებისთვის.", "Churchkhela boxes, honey jars and personalized cards for guests.", "Коробки чурчхелы, баночки мёда и именные открытки для гостей."),
    services: [{ name: "საჩუქარი სტუმრისთვის (1 ც.)", price: 8 }, { name: "მეჯვარის ყუთი", price: 65 }] },
  { name: "სალონი „ნათელა“", category: "beauty", city: "tbilisi", priceFrom: 80, priceTo: 450, icon: "💄", address: "თბილისი, პეკინის ქ. 41",
    short: s("პატარძლის თმა და მაკიაჟი, საცდელი ვიზიტით.", "Bridal hair and makeup, with a trial.", "Причёска и макияж невесты, с пробой."),
    description: s("პატარძლისა და დედების ვარცხნილობა და მაკიაჟი სალონში ან ადგილზე გასვლით.", "Hair and makeup for the bride and mothers, in the salon or on site.", "Причёски и макияж для невесты и мам, в салоне или с выездом."),
    services: [{ name: "პატარძლის პაკეტი", price: 350 }, { name: "საცდელი ვიზიტი", price: 100 }, { name: "სტუმრის მაკიაჟი", price: 80 }] },
  { name: "სილამაზის სტუდია „ლილე“", category: "beauty", city: "batumi", priceFrom: 60, priceTo: 300, icon: "🌸", address: "ბათუმი, გორგილაძის ქ. 27",
    short: s("მანიკიური, მაკიაჟი და ვარცხნილობა მთელი გუნდისთვის.", "Manicure, makeup and hair for the whole party.", "Маникюр, макияж и причёски для всей компании."),
    description: s("ჯგუფური პაკეტები მეჯვარეებისა და დაქალებისთვის.", "Group packages for bridesmaids and friends.", "Групповые пакеты для подружек невесты."),
    services: [{ name: "ჯგუფური პაკეტი (4 ადამიანი)", price: 280 }, { name: "მანიკიური", price: 60 }] },
  { name: "ფოტოგრაფი ლევან კ.", category: "photo", city: "tbilisi", priceFrom: 600, priceTo: 1800, featured: true, icon: "📷", address: "თბილისი (გასვლით მთელ საქართველოში)",
    short: s("რეპორტაჟული ფოტოგრაფია მთელი დღის განმავლობაში.", "Full-day documentary photography.", "Репортажная съёмка на весь день."),
    description: s("10 წლიანი გამოცდილება. ფოტოები 3 კვირაში, ონლაინ გალერეა სტუმრებისთვის.", "10 years of experience. Photos in 3 weeks, online gallery for guests.", "10 лет опыта. Фото через 3 недели, онлайн-галерея для гостей."),
    services: [{ name: "ნახევარი დღე (5 სთ)", price: 600 }, { name: "მთელი დღე", price: 1100 }, { name: "ფოტოწიგნი", price: 350 }] },
  { name: "ვიდეოსტუდია „კინო“", category: "photo", city: "tbilisi", priceFrom: 800, priceTo: 2500, icon: "🎥", address: "თბილისი, ყაზბეგის გამზ. 20",
    short: s("მოკლე ფილმი და სრული ვიდეო, დრონით.", "Short film and full video, with drone.", "Короткий фильм и полное видео, с дроном."),
    description: s("ორი ოპერატორი, დრონი და 3-წუთიანი კლიპი ქორწილის მეორე დღეს.", "Two operators, a drone and a 3-minute teaser the day after.", "Два оператора, дрон и 3-минутный клип на следующий день."),
    services: [{ name: "საქორწილო ფილმი", price: 1500 }, { name: "დრონით გადაღება", price: 300 }] },
  { name: "საქორწილო სალონი „თეთრი ია“", category: "bridal", city: "tbilisi", priceFrom: 900, priceTo: 6500, featured: true, icon: "👰", address: "თბილისი, აბაშიძის ქ. 34",
    gallery: ["👗", "💍", "👰", "✨"],
    short: s("იტალიური და ესპანური საქორწილო კაბები, ზომაზე მორგებით.", "Italian and Spanish wedding dresses, tailored to fit.", "Итальянские и испанские свадебные платья с подгонкой по фигуре."),
    description: s("200-ზე მეტი კაბა ახალი 2027 წლის კოლექციიდან. პირადი სტილისტი, ორი მორგება ფასში შედის, ფატა და აქსესუარები ადგილზე.", "Over 200 dresses from the new 2027 collection. Personal stylist, two fittings included, veils and accessories in store.", "Более 200 платьев из новой коллекции 2027. Личный стилист, две примерки включены, фата и аксессуары на месте."),
    services: [{ name: "კაბის ქირა (კოლექცია „ია“)", price: 900 }, { name: "ახალი კაბა (კოლექცია „ოქროს ხაზი“)", price: 3800 }, { name: "ინდივიდუალური შეკერვა", price: 6500 }, { name: "ფატა", price: 250 }] },
  { name: "ბუტიკი „ფატა“", category: "bridal", city: "batumi", priceFrom: 600, priceTo: 3200, icon: "👗", address: "ბათუმი, ჭავჭავაძის ქ. 51",
    gallery: ["👰", "🌸", "👠", "💐"],
    short: s("მსუბუქი კაბები ზღვისპირა ქორწილისთვის და მეჯვარეების კაბები.", "Light dresses for seaside weddings and dresses for bridesmaids.", "Лёгкие платья для свадьбы у моря и платья для подружек."),
    description: s("ბოჰო და მინიმალისტური სტილი, კაბები 34-დან 52 ზომამდე. მეჯვარეებისთვის ერთნაირი ფერის კომპლექტები.", "Boho and minimalist styles, sizes 34 to 52. Matching sets for bridesmaids.", "Стиль бохо и минимализм, размеры 34–52. Комплекты одного цвета для подружек."),
    services: [{ name: "კაბის ქირა", price: 600 }, { name: "კაბის შეძენა", price: 2400 }, { name: "მეჯვარის კაბა", price: 220 }, { name: "ფეხსაცმელი", price: 180 }] },
  { name: "ატელიე „ნინო მოდა“", category: "bridal", city: "kutaisi", priceFrom: 450, priceTo: 2800, icon: "🪡", address: "ქუთაისი, ნინოშვილის ქ. 8",
    gallery: ["👗", "🪡", "🧵", "👰"],
    short: s("ქართული ჩოხა-კაბები და საქორწილო კაბები ინდივიდუალური შეკვეთით.", "Georgian traditional dresses and wedding dresses made to order.", "Грузинские национальные и свадебные платья на заказ."),
    description: s("ვკერავთ ტრადიციულ ქართულ კაბებს და თანამედროვე საქორწილო კაბებს. შეკერვა 4-6 კვირაში, სამი მორგება.", "We sew traditional Georgian dresses and modern wedding dresses. Ready in 4-6 weeks, three fittings.", "Шьём традиционные грузинские и современные свадебные платья. Готово за 4–6 недель, три примерки."),
    services: [{ name: "ქართული კაბა (ქირა)", price: 450 }, { name: "ქართული კაბა (შეკერვა)", price: 1600 }, { name: "საქორწილო კაბის შეკერვა", price: 2800 }, { name: "კაბის მორგება / შეკეთება", price: 120 }] },
];

// ---------- Guests ----------
type G = [name: string, status: RsvpStatus, age: AgeGroup, members: [string, AgeGroup][], note?: string, host?: boolean];

const WEDDING_GUESTS: G[] = [
  ["ლევან კაპანაძე", "yes", "adult", [["ეკა კაპანაძე", "adult"], ["ნიკა კაპანაძე", "child4_10"]], "გილოცავთ! ❤️"],
  ["თამარ გელაშვილი", "yes", "adult", [["დავით გელაშვილი", "adult"]]],
  ["ლამარა ბერიძე", "yes", "adult", [], "ჩემო საყვარლებო, ვერ მოვითმენ!"],
  ["გიორგი წიკლაური", "maybe", "adult", [["ნანა წიკლაური", "adult"]], "საზღვარგარეთ ვარ, ვცდილობ ჩამოსვლას"],
  ["სანდრო ჩიქვაიძე", "no", "adult", [], "სამწუხაროდ, საზღვარგარეთ ვიქნები. გილოცავთ!"],
  ["მარიამ ჯღერენაია", "yes", "adult", [["ლუკა ჯღერენაია", "adult"], ["ანი ჯღერენაია", "child0_3"], ["საბა ჯღერენაია", "teen11"]]],
  ["ქეთევან მამალაძე", "yes", "adult", []],
  ["ზურაბ კიკნაძე", "yes", "adult", [["ნინო კიკნაძე", "adult"]], "", true],
  ["ანა ლომიძე", "maybe", "adult", []],
  ["ირაკლი ხარაიშვილი", "yes", "adult", [["სოფო ხარაიშვილი", "adult"], ["მარიამ-სოფიო ხარაიშვილი", "child4_10"]]],
];

const CORPORATE_GUESTS: G[] = [
  ["დავით მჭედლიძე", "yes", "adult", [["ნატო მჭედლიძე", "adult"]], "მე და ჩემი მეუღლე ვიქნებით"],
  ["ელენე ხუციშვილი", "yes", "adult", []],
  ["Anna Schmidt", "yes", "adult", [], "Looking forward to it!"],
  ["გიორგი ტაბიძე", "maybe", "adult", [], "იმ დღეს მივლინებიდან ვბრუნდები"],
  ["მარიამ ჩხეიძე", "yes", "adult", [["ლაშა ჩხეიძე", "adult"]]],
  ["Алексей Иванов", "yes", "adult", []],
  ["ნინო კვარაცხელია", "no", "adult", [], "შვებულებაში ვიქნები, კარგად გაერთეთ!"],
  ["ლუკა ბერიძე", "yes", "adult", []],
  ["თამთა ნოზაძე", "yes", "adult", [["ირაკლი ნოზაძე", "adult"]]],
  ["ზვიად გოგიჩაიშვილი", "maybe", "adult", []],
  ["ქეთევან ლორთქიფანიძე", "yes", "adult", [], "ვეგეტარიანული მენიუ თუ იქნება, კარგი იქნება"],
  ["ბექა მაღრაძე", "yes", "adult", [], "", true],
];

const BIRTHDAY_GUESTS: G[] = [
  ["ნათია გოგოლაძე", "yes", "adult", [["ანდრია გოგოლაძე", "child4_10"], ["ელენე გოგოლაძე", "child0_3"]]],
  ["თეონა მაისურაძე", "yes", "adult", [["დემე მაისურაძე", "child4_10"]]],
  ["ხატია ბაქრაძე", "yes", "adult", [["ნიკოლოზ ბაქრაძე", "child4_10"], ["ლიზი ბაქრაძე", "child4_10"]], "ლიზი პირველად მოდის, ცოტა მორცხვია 🙂"],
  ["ეკა დოლიძე", "maybe", "adult", [["ბექა დოლიძე", "child4_10"]]],
  ["ნინო ცერცვაძე", "yes", "adult", [["ლაზარე ცერცვაძე", "child4_10"], ["მარი ცერცვაძე", "child4_10"], ["გიგი ცერცვაძე", "child0_3"]]],
  ["სალომე აბაშიძე", "no", "adult", [], "ბოდიში, იმ დღეს ბაბუასთან ვართ სოფელში"],
  ["თინათინ ქავთარაძე", "yes", "adult", [["ილია ქავთარაძე", "child4_10"]]],
  ["მაკა რევაზიშვილი", "yes", "adult", [["ნიკა რევაზიშვილი", "child4_10"], ["ტასო რევაზიშვილი", "child4_10"]]],
  ["ლელა ფირცხალავა", "yes", "adult", [["საბა ფირცხალავა", "child4_10"], ["ანა ფირცხალავა", "child4_10"]]],
  ["ქეთი სულაბერიძე", "maybe", "adult", [["დათა სულაბერიძე", "child4_10"]]],
  ["ბაბუა ზურა", "yes", "adult", [["ბებია ციალა", "adult"]], "", true],
  ["ია გაბუნია", "yes", "adult", [["ლუკა გაბუნია", "child4_10"], ["ნიკა გაბუნია", "child4_10"], ["მარიამ გაბუნია", "teen11"]]],
];

async function main() {
  mkdirSync("public/mock", { recursive: true });
  mkdirSync("data", { recursive: true });
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const categories: CategoryDoc[] = DEFAULT_CATEGORIES.map((c, i) => ({ _id: id("ca", i + 1), ...c, order: i, createdAt: daysAgo(90) }));

  const users: UserDoc[] = [];
  const user = (n: number, email: string, name: string, role: UserDoc["role"]) => {
    const u: UserDoc = { _id: id("a", n), email, name, role, passwordHash, providers: ["password"], favorites: [], isDemo: true, createdAt: daysAgo(60) };
    users.push(u);
    return u;
  };
  const host = user(1, "host@gvewvie.test", "ნინო ბერიძე", "host");
  const vendorUser = user(2, "vendor@gvewvie.test", "სტუდია „ნათელი სანთელი“", "vendor");
  const reviewers = [user(3, "ana@gvewvie.test", "ანა და დათო", "host"), user(4, "mari@gvewvie.test", "მარი და ლუკა", "host"), user(5, "tamar@gvewvie.test", "თამარ ჯაფარიძე", "host")];

  // Vendors with mock cover + gallery
  const vendors: VendorDoc[] = VENDORS.map((v, i) => {
    const vid = id("b", i + 1);
    const icons = [v.icon, ...(v.gallery ?? [v.icon, v.icon])];
    const files = icons.map((icon, variant) => {
      const file = `vendor-${i + 1}-${variant}.svg`;
      writeFileSync(`public/mock/${file}`, coverSvg(icon, v.name, i, variant));
      return `/mock/${file}`;
    });
    return {
      _id: vid, name: v.name, category: v.category, city: v.city, priceFrom: v.priceFrom, priceTo: v.priceTo, capacity: v.capacity,
      short: v.short, description: v.description, coverUrl: files[0], photos: files.slice(1), services: v.services,
      address: v.address, mapUrl: `https://maps.google.com/?q=${encodeURIComponent(v.address)}`,
      phone: "+995 555 12 34 56", whatsapp: "+995 555 12 34 56", viber: "+995 555 12 34 56",
      status: "approved", featured: !!v.featured, ratingAvg: 0, ratingCount: 0, isDemo: true, createdAt: daysAgo(80 - i),
    };
  });
  writeFileSync("public/mock/vendor-pending.svg", coverSvg("🕯️", "ნათელი სანთელი", 6, 0));
  vendors.push({
    _id: id("b", 99), owner: vendorUser._id, name: "სტუდია „ნათელი სანთელი“", category: "handmade", city: "tbilisi", priceFrom: 40, priceTo: 180,
    short: s("ხელნაკეთი სანთლები ჯვრისწერისა და სუფრისთვის.", "Handmade candles for the ceremony and the table.", "Свечи ручной работы для венчания и стола."),
    description: s("ვამზადებთ სანთლებს ბუნებრივი ცვილით, ინდივიდუალური შეკვეთით.", "We make candles from natural wax, made to order.", "Делаем свечи из натурального воска на заказ."),
    coverUrl: "/mock/vendor-pending.svg", photos: [], services: [{ name: "სანთლების წყვილი", price: 90 }],
    phone: "+995 555 00 00 01", whatsapp: "+995 555 00 00 01", status: "pending", featured: false, featuredRequested: true,
    ratingAvg: 0, ratingCount: 0, isDemo: false, createdAt: daysAgo(2), updatedAt: daysAgo(1),
  });

  // Reviews
  const reviews: ReviewDoc[] = [];
  const texts = [
    [5, "ყველაფერი იყო საოცარი, სტუმრები აღფრთოვანებულები იყვნენ!"],
    [4, "ძალიან კარგი მომსახურება, ოდნავ დაგვიანდნენ."],
    [5, "გირჩევთ ყველას. პროფესიონალები."],
  ] as const;
  vendors.filter((v) => v.status === "approved").forEach((v, vi) => {
    const count = (vi % 3) + 1;
    for (let i = 0; i < count; i++) {
      const [rating, text] = texts[(vi + i) % texts.length];
      reviews.push({ _id: id("c", reviews.length + 1), vendor: v._id, user: reviewers[i]._id, userName: reviewers[i].name, rating, text, hidden: false, createdAt: daysAgo(30 - vi) });
    }
    const rs = reviews.filter((r) => r.vendor === v._id);
    v.ratingAvg = rs.reduce((n, r) => n + r.rating, 0) / rs.length;
    v.ratingCount = rs.length;
  });

  // Events
  writeFileSync("public/mock/event-wedding.svg", coverSvg("💍", "ნინო & გიორგი", 0, 1));
  writeFileSync("public/mock/event-birthday.svg", coverSvg("🎈", "ლუკა 6", 6, 1));
  const year = new Date().getFullYear() + 1;
  const wedding: EventDoc = {
    _id: DEMO_WEDDING_ID, owner: host._id, type: "wedding", title: "ნინოსა და გიორგის ქორწილი", hosts: "ნინო & გიორგი",
    date: `${year}-06-12T15:00:00+04:00`, locationName: "მარანი „ძველი ვაზი“", address: "თელავი, ჭავჭავაძის ქ. 12",
    mapUrl: "https://maps.google.com/?q=Telavi", coverUrl: "/mock/event-wedding.svg",
    message: "სიყვარულით გეპატიჟებით ჩვენი ცხოვრების ყველაზე მნიშვნელოვან დღეს. თქვენი იქ ყოფნა ჩვენთვის უდიდესი საჩუქარია.",
    timeline: [
      { time: "13:00", title: "ხელმოწერა", place: "იუსტიციის სახლი, თელავი" },
      { time: "15:00", title: "ჯვრისწერა", place: "ალავერდის ტაძარი" },
      { time: "18:00", title: "მისაღები და ფოტოსესია", place: "მარანი „ძველი ვაზი“" },
      { time: "19:00", title: "ქორწილი", place: "მარანი „ძველი ვაზი“" },
    ],
    template: "georgian", rsvpDeadline: `${year}-05-20T23:59:59+04:00`,
    gift: { enabled: true, bank: "tbc", iban: "GE29TB0000000000000001", holder: "ნინო ბერიძე" },
    package: { basePrice: 0, includedAdults: 25, includedKids: 5, extraAdult: 75, extraKid: 30, includeMaybe: false, babiesFree: true },
    plan: "p100", selectedVendors: [vendors[0]._id, vendors[6]._id, vendors[9]._id, vendors[13]._id],
    budget: defaultBudget("wedding", "ka").map((b, i) => ({ _id: id("d", i + 1), ...b, planned: [15000, 3000, 1800, 3000, 2000, 1200][i] ?? 0, spent: [5000, 1100, 0, 1200, 0, 1200][i] ?? 0 })),
    checklist: defaultChecklist("wedding", "ka").map((c, i) => ({ _id: id("e", i + 1), ...c, done: i < 7 })),
    summaryToken: randomBytes(12).toString("base64url"), isDemo: true, createdAt: daysAgo(40),
  };
  const birthday: EventDoc = {
    _id: DEMO_BIRTHDAY_ID, owner: host._id, type: "birthday", title: "ლუკას მე-6 დაბადების დღე", hosts: "ნინო და გიორგი",
    date: new Date(Date.now() + 18 * 86_400_000).toISOString().slice(0, 10) + "T16:00:00+04:00",
    locationName: "გასართობი ცენტრი „ჯუნგლი“", address: "თბილისი, ვაჟა-ფშაველას გამზ. 71", mapUrl: "https://maps.google.com/?q=Tbilisi",
    coverUrl: "/mock/event-birthday.svg",
    message: "ლუკა 6 წლის ხდება! 🎉 მოდით ერთად ვითამაშოთ, ვიცეკვოთ და ტორტი გავჭამოთ.",
    timeline: [
      { time: "16:00", title: "შეკრება და თამაშები", place: "სათამაშო ზონა" },
      { time: "17:00", title: "შოუ „მეცნიერი“" },
      { time: "17:45", title: "ტორტი და სანთლები 🎂" },
      { time: "18:30", title: "დასრულება" },
    ],
    template: "kids", gift: { enabled: true, title: "ლუკას საჩუქრის ყულაბა", bank: "bog", iban: "GE60BG0000000000000002", holder: "ნინო ბერიძე" },
    package: { basePrice: 650, includedAdults: 10, includedKids: 20, extraAdult: 15, extraKid: 25, includeMaybe: false, babiesFree: true },
    plan: "free", selectedVendors: [vendors[3]._id, vendors[7]._id],
    budget: defaultBudget("birthday", "ka").map((b, i) => ({ _id: id("f", i + 1), ...b, planned: [650, 180, 120, 350][i] ?? 0, spent: [200, 0, 0, 0][i] ?? 0 })),
    checklist: defaultChecklist("birthday", "ka").map((c, i) => ({ _id: id("1f", i + 1), ...c, done: i < 3 })),
    summaryToken: randomBytes(12).toString("base64url"), isDemo: true, createdAt: daysAgo(12),
  };
  writeFileSync("public/mock/event-corporate.svg", coverSvg("🥂", "Tbilisi Tech 2026", 7, 1));
  const corporate: EventDoc = {
    _id: DEMO_CORPORATE_ID, owner: host._id, type: "corporate", title: "„თბილისი ტექის“ საახალწლო წვეულება", hosts: "„თბილისი ტექის“ გუნდი",
    date: new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10) + "T19:30:00+04:00",
    locationName: "რესტორანი „მტკვრის ნაპირი“", address: "თბილისი, აღმაშენებლის გამზ. 140", mapUrl: "https://maps.google.com/?q=Tbilisi",
    coverUrl: "/mock/event-corporate.svg",
    message: "ძვირფასო კოლეგებო! მადლობა წარმატებული წლისთვის. გეპატიჟებით საახალწლო წვეულებაზე — შეგიძლიათ მოიყვანოთ მეუღლე ან პარტნიორი.",
    timeline: [
      { time: "19:30", title: "მისასალმებელი კოქტეილი", place: "ტერასა" },
      { time: "20:15", title: "დირექტორის სიტყვა და დაჯილდოება", place: "დიდი დარბაზი" },
      { time: "21:00", title: "ვახშამი და ცოცხალი მუსიკა" },
      { time: "23:00", title: "DJ და ცეკვა" },
    ],
    template: "classic", rsvpDeadline: new Date(Date.now() + 6 * 86_400_000).toISOString().slice(0, 10) + "T23:59:59+04:00",
    gift: { enabled: false, bank: "tbc", iban: "", holder: "" },
    package: { basePrice: 0, includedAdults: 15, includedKids: 0, extraAdult: 85, extraKid: 35, includeMaybe: true, babiesFree: true },
    plan: "p100", selectedVendors: [vendors[1]._id, vendors[14]._id],
    budget: defaultBudget("corporate", "ka").map((b, i) => ({ _id: id("2f", i + 1), ...b, planned: [1700, 900, 600, 300, 500][i] ?? 0, spent: [850, 0, 600, 0, 0][i] ?? 0 })),
    checklist: defaultChecklist("corporate", "ka").map((c, i) => ({ _id: id("3f", i + 1), ...c, done: i < 4 })),
    summaryToken: randomBytes(12).toString("base64url"), isDemo: true, createdAt: daysAgo(8),
  };
  host.favorites = [vendors[1]._id, vendors[4]._id, vendors[12]._id];

  const rsvps: RsvpDoc[] = [];
  const addGuests = (eventId: string, list: G[], start: number) =>
    list.forEach(([name, status, ageGroup, members, note, byHost], i) =>
      rsvps.push({
        _id: id("9", rsvps.length + 1), event: eventId, deviceId: byHost ? undefined : randomBytes(16).toString("hex"),
        name, ageGroup, status, members: members.map(([n, a]) => ({ name: n, ageGroup: a })), note: note || undefined,
        source: byHost ? "host" : "guest", createdAt: daysAgo(start - i, 9 + (i % 10)),
      }),
    );
  addGuests(DEMO_WEDDING_ID, WEDDING_GUESTS, 20);
  addGuests(DEMO_BIRTHDAY_ID, BIRTHDAY_GUESTS, 14);
  addGuests(DEMO_CORPORATE_ID, CORPORATE_GUESTS, 7);

  const photos: PhotoDoc[] = ["🥂", "💃", "🎻", "💐"].map((icon, i) => {
    const file = `album-${i + 1}.svg`;
    writeFileSync(`public/mock/${file}`, coverSvg(icon, "", i + 2, (i % 2) + 1));
    return { _id: id("7", i + 1), event: DEMO_WEDDING_ID, url: `/mock/${file}`, uploaderName: ["თამარ", "ლევანი", "მარიამი", "ანა"][i], createdAt: daysAgo(1, i) };
  });

  const data = { users, categories, vendors, reviews, events: [wedding, birthday, corporate], rsvps, photos };
  writeFileSync("data/data.json", JSON.stringify(data, null, 2));
  console.log(
    `data/data.json: ${users.length} users, ${vendors.length} vendors, ${reviews.length} reviews, ${data.events.length} events, ${rsvps.length} RSVPs, ${photos.length} photos` +
      ". Admin sign-in uses ADMIN_EMAIL / ADMIN_PASSWORD from the environment.",
  );
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
