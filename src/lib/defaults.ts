import { pick, type L10n, type Locale } from "./config";

// Pre-filled Georgian wedding checklist, by months before the wedding.
const CHECKLIST: { m: number; t: L10n }[] = [
  { m: 12, t: { ka: "ბიუჯეტის განსაზღვრა", en: "Set the budget", ru: "Определить бюджет" } },
  { m: 12, t: { ka: "სტუმრების სავარაუდო სიის შედგენა", en: "Draft the guest list", ru: "Составить примерный список гостей" } },
  { m: 10, t: { ka: "რესტორნის / მარნის დაჯავშნა", en: "Book the restaurant / hall", ru: "Забронировать ресторан" } },
  { m: 10, t: { ka: "ეკლესიისა და მღვდლის შეთანხმება ჯვრისწერისთვის", en: "Arrange the church and priest for the ceremony", ru: "Договориться с церковью и священником о венчании" } },
  { m: 9, t: { ka: "ფოტოგრაფისა და ვიდეოგრაფის დაჯავშნა", en: "Book photographer and videographer", ru: "Забронировать фотографа и видеографа" } },
  { m: 8, t: { ka: "მუსიკის / ანსამბლის შერჩევა", en: "Choose music / band", ru: "Выбрать музыку / ансамбль" } },
  { m: 6, t: { ka: "კაბისა და კოსტიუმის შერჩევა", en: "Choose dress and suit", ru: "Выбрать платье и костюм" } },
  { m: 6, t: { ka: "მეჯვარეების არჩევა", en: "Choose the best man and maid of honor (mejvare)", ru: "Выбрать шаферов (меджваре)" } },
  { m: 5, t: { ka: "იუსტიციის სახლში ხელმოწერის დაჯავშნა", en: "Book civil registration at the Public Service Hall", ru: "Записаться на регистрацию в Доме юстиции" } },
  { m: 4, t: { ka: "გვირგვინებისა და სანთლების შეკვეთა", en: "Order crowns and candles", ru: "Заказать венцы и свечи" } },
  { m: 4, t: { ka: "ბეჭდების შეძენა", en: "Buy the rings", ru: "Купить кольца" } },
  { m: 3, t: { ka: "მოსაწვევების გაგზავნა", en: "Send the invitations", ru: "Разослать приглашения" } },
  { m: 3, t: { ka: "თამადის შერჩევა", en: "Choose the tamada (toastmaster)", ru: "Выбрать тамаду" } },
  { m: 2, t: { ka: "ყვავილებისა და დეკორის შეთანხმება", en: "Arrange flowers and decor", ru: "Согласовать цветы и декор" } },
  { m: 2, t: { ka: "ტორტის შეკვეთა", en: "Order the cake", ru: "Заказать торт" } },
  { m: 1, t: { ka: "მენიუს დამტკიცება რესტორანთან", en: "Confirm the menu with the restaurant", ru: "Утвердить меню с рестораном" } },
  { m: 1, t: { ka: "თმისა და მაკიაჟის საცდელი ვიზიტი", en: "Hair and makeup trial", ru: "Пробная причёска и макияж" } },
  { m: 0, t: { ka: "სტუმრების საბოლოო რაოდენობის შეტყობინება რესტორნისთვის", en: "Give the final headcount to the restaurant", ru: "Сообщить ресторану точное число гостей" } },
  { m: 0, t: { ka: "სუფრის განლაგების დაგეგმვა", en: "Plan the seating", ru: "Спланировать рассадку" } },
];

const BUDGET: L10n[] = [
  { ka: "რესტორანი", en: "Restaurant", ru: "Ресторан" },
  { ka: "ფოტო და ვიდეო", en: "Photo & video", ru: "Фото и видео" },
  { ka: "მუსიკა", en: "Music", ru: "Музыка" },
  { ka: "კაბა და კოსტიუმი", en: "Dress & suit", ru: "Платье и костюм" },
  { ka: "ყვავილები და დეკორი", en: "Flowers & decor", ru: "Цветы и декор" },
  { ka: "ბეჭდები", en: "Rings", ru: "Кольца" },
];

export function defaultChecklist(locale: Locale) {
  return CHECKLIST.map((c) => ({ title: pick(c.t, locale), monthsBefore: c.m, done: false }));
}

export function defaultBudget(locale: Locale) {
  return BUDGET.map((b) => ({ title: pick(b, locale), planned: 0, spent: 0 }));
}
