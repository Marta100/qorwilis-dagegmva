/**
 * npm run seed            → categories, admin (from .env.local), and full mock data
 * npm run seed:clear-demo → removes all mock data (demo users, vendors, wedding, invitations, reviews)
 *
 * Writes to data/data.json by default, or to MongoDB when MONGODB_URI is set.
 * All mock accounts use DEMO_PASSWORD below and end in @kulaba.test. They are test values only.
 */
import bcrypt from "bcryptjs";
import { getDb, driverName, newId, type DB } from "../src/lib/data";
import { DEFAULT_CATEGORIES } from "../src/lib/config";
import { defaultBudget, defaultChecklist } from "../src/lib/defaults";

const DEMO_PASSWORD = "demo-password-2026";

type Demo = { name: string; category: string; city: string; priceFrom?: number; capacity?: number; ka: string; en: string; ru: string };

// Fictional businesses. Names end with "(დემო)" so they are never mistaken for real ones.
const DEMO_VENDORS: Demo[] = [
  { name: "მარანი „ძველი ვაზი“ (დემო)", category: "restaurants", city: "kakheti", priceFrom: 60, capacity: 300,
    ka: "ღია ეზო ვენახის ხედით, ქართული სამზარეულო და საკუთარი ღვინო.", en: "Open courtyard with vineyard views, Georgian cuisine and house wine.", ru: "Открытый двор с видом на виноградник, грузинская кухня и домашнее вино." },
  { name: "რესტორანი „მტკვრის ნაპირი“ (დემო)", category: "restaurants", city: "tbilisi", priceFrom: 80, capacity: 450,
    ka: "ორი დარბაზი და ტერასა მდინარის ხედით. ცოცხალი მუსიკის სცენა.", en: "Two halls and a riverside terrace. Stage for live music.", ru: "Два зала и терраса у реки. Сцена для живой музыки." },
  { name: "ზღვისპირა დარბაზი „ტალღა“ (დემო)", category: "restaurants", city: "batumi", priceFrom: 70, capacity: 250,
    ka: "ქორწილი ზღვის პირას, მზის ჩასვლის ფოტოებით.", en: "A seaside wedding with sunset photos.", ru: "Свадьба у моря с фото на закате." },
  { name: "სალონი „ნათელა“ (დემო)", category: "salons", city: "tbilisi", priceFrom: 150,
    ka: "პატარძლის თმა და მაკიაჟი, საცდელი ვიზიტით.", en: "Bridal hair and makeup, with a trial session.", ru: "Свадебная причёска и макияж, с пробным визитом." },
  { name: "ყვავილები „იასამანი“ (დემო)", category: "flowers", city: "tbilisi", priceFrom: 90,
    ka: "პატარძლის თაიგულები, სუფრის კომპოზიციები და თაღები.", en: "Bridal bouquets, table arrangements and arches.", ru: "Букеты невесты, композиции на стол и арки." },
  { name: "ხელნაკეთი სანთლები „ცვილი“ (დემო)", category: "candles", city: "mtskheta", priceFrom: 35,
    ka: "ჯვრისწერის სანთლები ბუნებრივი ცვილისგან, ხელით მორთული.", en: "Ceremony candles of natural beeswax, hand-decorated.", ru: "Венчальные свечи из натурального воска, ручная роспись." },
  { name: "გვირგვინები „ოქროს ძაფი“ (დემო)", category: "crowns", city: "tbilisi", priceFrom: 120,
    ka: "ჯვრისწერის გვირგვინები მინანქრით და ქართული ორნამენტით.", en: "Wedding crowns with enamel and Georgian ornament.", ru: "Венчальные венцы с эмалью и грузинским орнаментом." },
  { name: "ფოტოგრაფი ლევან კ. (დემო)", category: "photographers", city: "tbilisi", priceFrom: 600,
    ka: "რეპორტაჟული ფოტოგრაფია მთელი დღის განმავლობაში.", en: "Full-day documentary wedding photography.", ru: "Репортажная съёмка на весь день." },
  { name: "ფოტოსტუდია „კადრი“ (დემო)", category: "photographers", city: "kutaisi", priceFrom: 450,
    ka: "ფოტოსესია ქუთაისსა და იმერეთში.", en: "Photo sessions in Kutaisi and Imereti.", ru: "Фотосессии в Кутаиси и Имерети." },
  { name: "ვიდეოსტუდია „კინო ქორწილი“ (დემო)", category: "videographers", city: "tbilisi", priceFrom: 800,
    ka: "მოკლე ფილმი და სრული ვიდეო, დრონით.", en: "Short film and full video, with drone.", ru: "Короткий фильм и полное видео, с дроном." },
  { name: "ხელმოწერის ადგილი „ძველი ქალაქი“ (დემო)", category: "civil-venues", city: "tbilisi", priceFrom: 100, capacity: 40,
    ka: "ლამაზი ეზო ხელმოწერის ცერემონიისთვის.", en: "A charming courtyard for the civil ceremony.", ru: "Уютный двор для церемонии регистрации." },
  { name: "ლოკაცია „ჩაის პლანტაცია“ (დემო)", category: "photo-locations", city: "batumi", priceFrom: 50,
    ka: "მწვანე ფერდობები ფოტოსესიისთვის.", en: "Green hillsides for your photo shoot.", ru: "Зелёные склоны для фотосессии." },
  { name: "ანსამბლი „ჩონგური“ (დემო)", category: "music", city: "tbilisi", priceFrom: 900,
    ka: "ქართული ხალხური სიმღერები და ცეკვა.", en: "Georgian folk songs and dance.", ru: "Грузинские народные песни и танцы." },
  { name: "სახელოსნო „თეთრი კაბა“ (დემო)", category: "attire", city: "tbilisi", priceFrom: 700,
    ka: "საქორწილო კაბები და ჩოხები შეკვეთით.", en: "Made-to-order wedding dresses and chokhas.", ru: "Свадебные платья и чохи на заказ." },
  { name: "საკონდიტრო „ნუში“ (დემო)", category: "cakes", city: "rustavi", priceFrom: 200,
    ka: "მრავალსართულიანი ტორტები და დესერტის მაგიდა.", en: "Tiered cakes and dessert tables.", ru: "Многоярусные торты и сладкий стол." },
  { name: "დეკორი „სუფრა“ (დემო)", category: "decor", city: "tbilisi", priceFrom: 400,
    ka: "დარბაზის მორთვა, განათება და ქსოვილები.", en: "Hall decoration, lighting and textiles.", ru: "Оформление зала, свет и текстиль." },
];

const iso = (s: string) => new Date(s).toISOString();

async function clearDemo(db: DB) {
  const users = await db.users.find({ isDemo: true });
  const ids = users.map((u) => u._id);
  const weddings = await db.weddings.find({ owner: { $in: ids } });
  await db.invitations.remove({ wedding: { $in: weddings.map((w) => w._id) } });
  await db.weddings.remove({ owner: { $in: ids } });
  const vendors = [...(await db.vendors.find({ isDemo: true })), ...(await db.vendors.find({ owner: { $in: ids } }))];
  await db.reviews.remove({ vendor: { $in: vendors.map((v) => v._id) } });
  await db.reviews.remove({ user: { $in: ids } });
  await db.vendors.remove({ isDemo: true });
  await db.vendors.remove({ owner: { $in: ids } });
  await db.users.remove({ isDemo: true });
  console.log(`Removed mock data (${users.length} users, ${vendors.length} vendors).`);
}

async function seedBase(db: DB) {
  for (const [i, c] of DEFAULT_CATEGORIES.entries()) {
    const fields = { icon: c.icon, name: c.name, order: i };
    if (await db.categories.findOne({ slug: c.slug })) await db.categories.update({ slug: c.slug }, fields);
    else await db.categories.insert({ slug: c.slug, ...fields });
  }
  console.log(`Categories: ${DEFAULT_CATEGORIES.length}`);

  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set: admin not created.");
  if (password.length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
  const passwordHash = await bcrypt.hash(password, 10);
  if (await db.users.findOne({ email })) await db.users.update({ email }, { role: "admin", passwordHash });
  else await db.users.insert({ email, name: "Admin", role: "admin", passwordHash, favorites: [] });
  console.log(`Admin: ${email}`);
}

async function seedMock(db: DB) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = (email: string, name: string, role: "couple" | "vendor") =>
    db.users.insert({ email, name, role, passwordHash, favorites: [], isDemo: true });

  // Vendors
  const vendors = [];
  for (const d of DEMO_VENDORS) {
    vendors.push(
      await db.vendors.insert({
        name: d.name, category: d.category, city: d.city, priceFrom: d.priceFrom, capacity: d.capacity,
        description: { ka: d.ka, en: d.en, ru: d.ru },
        phone: "+995 500 00 00 00", whatsapp: "+995 500 00 00 00", viber: "+995 500 00 00 00",
        address: "თბილისი (დემო მისამართი)",
        photos: [], status: "approved", ratingAvg: 0, ratingCount: 0, isDemo: true,
      }),
    );
  }

  // A vendor account whose profile waits for admin approval
  const vendorUser = await user("vendor@kulaba.test", "სტუდია „ნათელი სანთელი“", "vendor");
  await db.vendors.insert({
    owner: vendorUser._id, name: "სტუდია „ნათელი სანთელი“ (დემო)", category: "candles", city: "tbilisi", priceFrom: 40,
    description: { ka: "ხელნაკეთი სანთლები ჯვრისწერისა და სუფრისთვის.", en: "Handmade candles for the ceremony and the table.", ru: "Свечи ручной работы для венчания и стола." },
    phone: "+995 555 00 00 01", whatsapp: "+995 555 00 00 01", photos: [],
    status: "pending", ratingAvg: 0, ratingCount: 0, isDemo: false, updatedAt: new Date().toISOString(),
  });

  // Couples who left reviews
  const reviewers = [
    await user("ana@kulaba.test", "ანა და დათო", "couple"),
    await user("mari@kulaba.test", "მარი და ლუკა", "couple"),
    await user("tamar@kulaba.test", "თამარ და ნიკა", "couple"),
  ];
  const reviewTexts = [
    [5, "ყველაფერი იყო საოცარი, სტუმრები აღფრთოვანებულები იყვნენ!"],
    [4, "ძალიან კარგი მომსახურება, ოდნავ დაგვიანდნენ."],
    [5, "გირჩევთ ყველას. პროფესიონალები."],
  ] as const;
  for (const [vi, v] of vendors.slice(0, 8).entries()) {
    const count = (vi % 3) + 1;
    for (let i = 0; i < count; i++) {
      const [rating, text] = reviewTexts[(vi + i) % reviewTexts.length];
      await db.reviews.insert({ vendor: v._id, user: reviewers[i]._id, userName: reviewers[i].name, rating, text, hidden: false });
    }
    const rs = await db.reviews.find({ vendor: v._id });
    await db.vendors.update({ _id: v._id }, { ratingAvg: rs.reduce((n, r) => n + r.rating, 0) / rs.length, ratingCount: rs.length });
  }

  // The main demo couple with a filled-in wedding
  const couple = await user("couple@kulaba.test", "ნინო და გიორგი", "couple");
  await db.users.update({ _id: couple._id }, { favorites: [vendors[0]._id, vendors[6]._id, vendors[7]._id] });
  const checklist = defaultChecklist("ka").map((c, i) => ({ _id: newId(), ...c, done: i < 7 }));
  const planned = [12000, 2500, 1800, 3000, 1500, 1200];
  const spent = [4000, 1000, 0, 1200, 0, 1200];
  const budget = defaultBudget("ka").map((b, i) => ({ _id: newId(), ...b, planned: planned[i] ?? 0, spent: spent[i] ?? 0 }));
  const wedding = await db.weddings.insert({
    owner: couple._id,
    partner1: "ნინო",
    partner2: "გიორგი",
    date: iso("2027-06-12T12:00:00+04:00"),
    rsvpDeadline: iso("2027-05-20T23:59:59+04:00"),
    template: "georgian",
    welcomeText: "სიყვარულით გეპატიჟებით ჩვენი ცხოვრების ყველაზე მნიშვნელოვან დღეს. თქვენი იქ ყოფნა ჩვენთვის უდიდესი საჩუქარია.",
    schedule: [
      { time: "15:00", title: "ჯვრისწერა", place: "სამების საკათედრო ტაძარი", mapUrl: "https://maps.google.com/?q=Sameba+Cathedral+Tbilisi" },
      { time: "19:00", title: "ქორწილი", place: "რესტორანი „მტკვრის ნაპირი“ (დემო)", mapUrl: "https://maps.google.com/?q=Tbilisi" },
    ],
    kulabaEnabled: true,
    iban: "GE29TB0000000000000001",
    bankName: "TBC Bank",
    accountHolder: "ნინო ბერიძე",
    plan: "free",
    planRequest: { plan: "p100", requestedAt: new Date().toISOString() },
    checklist,
    budget,
  });

  const guests: [string, string, number, "pending" | "yes" | "no", number, string?, number?, string?][] = [
    ["demo-beridze", "ბერიძეების ოჯახი", 4, "yes", 4, "აუცილებლად მოვალთ! 🥂", 200, "ბედნიერებას გისურვებთ!"],
    ["demo-kapanadze", "ლევან და ეკა კაპანაძე", 2, "yes", 2, "გილოცავთ!", 150],
    ["demo-giorgadze", "ბებია ლამარა", 1, "yes", 1, "ჩემო საყვარლებო, ვერ მოვითმენ!"],
    ["demo-chikvaidze", "სანდრო ჩიქვაიძე", 2, "no", 0, "სამწუხაროდ, საზღვარგარეთ ვიქნები. გილოცავთ!", 100, "ვიზეიმებთ როცა ჩამოვალ!"],
    ["demo-tsiklauri", "წიკლაურების ოჯახი", 5, "pending", 0],
    ["demo-mamaladze", "ქეთი მამალაძე", 2, "pending", 0],
    ["demo-jgerenaia", "დათო ჯღერენაია", 1, "yes", 1],
    ["demo-kiknadze", "კიკნაძეების ოჯახი", 3, "pending", 0],
  ];
  for (const [token, guestName, maxPeople, status, attending, message, giftAmount, giftMessage] of guests) {
    await db.invitations.insert({
      wedding: wedding._id, token, guestName, maxPeople, status, attending, message,
      respondedAt: status === "pending" ? undefined : new Date().toISOString(),
      giftAmount, giftMessage, giftAt: giftAmount ? new Date().toISOString() : undefined,
    });
  }
  console.log(`Mock data: ${DEMO_VENDORS.length + 1} vendors, 5 demo users, 1 wedding, ${guests.length} invitations.`);
}

async function main() {
  const db = await getDb();
  console.log(`Driver: ${driverName()}`);
  await clearDemo(db);
  if (process.argv.includes("--clear-demo")) return;
  await seedBase(db);
  await seedMock(db);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (driverName() === "mongo") await (await import("mongoose")).default.disconnect();
  });
