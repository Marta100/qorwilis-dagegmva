import { pick, type EventType, type L10n, type Locale } from "./config";

type Task = { m: number; t: L10n };

// Pre-filled checklists, by months before the event.
const WEDDING: Task[] = [
  { m: 12, t: { ka: "ბიუჯეტის განსაზღვრა", en: "Set the budget", ru: "Определить бюджет" } },
  { m: 12, t: { ka: "სტუმრების სავარაუდო სიის შედგენა", en: "Draft the guest list", ru: "Составить примерный список гостей" } },
  { m: 10, t: { ka: "რესტორნის / დარბაზის დაჯავშნა", en: "Book the restaurant / venue", ru: "Забронировать ресторан / зал" } },
  { m: 10, t: { ka: "ეკლესიისა და მღვდლის შეთანხმება ჯვრისწერისთვის", en: "Arrange the church and priest", ru: "Договориться с церковью о венчании" } },
  { m: 9, t: { ka: "ფოტოგრაფისა და ვიდეოგრაფის დაჯავშნა", en: "Book photographer and videographer", ru: "Забронировать фото- и видеографа" } },
  { m: 6, t: { ka: "კაბისა და კოსტიუმის შერჩევა", en: "Choose dress and suit", ru: "Выбрать платье и костюм" } },
  { m: 6, t: { ka: "მეჯვარეების არჩევა", en: "Choose the mejvare (best man / maid of honor)", ru: "Выбрать меджваре (шаферов)" } },
  { m: 5, t: { ka: "იუსტიციის სახლში ხელმოწერის დაჯავშნა", en: "Book civil registration at the Public Service Hall", ru: "Записаться на регистрацию в Доме юстиции" } },
  { m: 4, t: { ka: "გვირგვინებისა და სანთლების შეკვეთა", en: "Order crowns and candles", ru: "Заказать венцы и свечи" } },
  { m: 3, t: { ka: "მოსაწვევის ბმულის გაგზავნა", en: "Send the invitation link", ru: "Разослать ссылку-приглашение" } },
  { m: 3, t: { ka: "თამადის შერჩევა", en: "Choose the tamada (toastmaster)", ru: "Выбрать тамаду" } },
  { m: 2, t: { ka: "ყვავილებისა და დეკორის შეთანხმება", en: "Arrange flowers and decor", ru: "Согласовать цветы и декор" } },
  { m: 1, t: { ka: "მენიუს დამტკიცება", en: "Confirm the menu", ru: "Утвердить меню" } },
  { m: 0, t: { ka: "საბოლოო რაოდენობის შეტყობინება რესტორნისთვის", en: "Give the final headcount to the venue", ru: "Сообщить ресторану точное число гостей" } },
];

const BIRTHDAY: Task[] = [
  { m: 2, t: { ka: "ბიუჯეტისა და სტუმრების რაოდენობის განსაზღვრა", en: "Set budget and guest count", ru: "Определить бюджет и число гостей" } },
  { m: 2, t: { ka: "გასართობი ცენტრის / დარბაზის დაჯავშნა", en: "Book the entertainment center / venue", ru: "Забронировать развлекательный центр / зал" } },
  { m: 1, t: { ka: "მოსაწვევის ბმულის გაგზავნა მშობლებისთვის", en: "Send the invitation link to parents", ru: "Отправить ссылку-приглашение родителям" } },
  { m: 1, t: { ka: "ანიმატორის / შოუს შერჩევა", en: "Choose an animator / show", ru: "Выбрать аниматора / шоу" } },
  { m: 1, t: { ka: "ტორტის შეკვეთა", en: "Order the cake", ru: "Заказать торт" } },
  { m: 0, t: { ka: "საჩუქრების და დეკორის მომზადება", en: "Prepare favors and decor", ru: "Подготовить подарки и декор" } },
  { m: 0, t: { ka: "ზუსტი რაოდენობის შეტყობინება ცენტრისთვის", en: "Give the final headcount to the venue", ru: "Сообщить центру точное число гостей" } },
];

const GENERIC: Task[] = [
  { m: 3, t: { ka: "ბიუჯეტის განსაზღვრა", en: "Set the budget", ru: "Определить бюджет" } },
  { m: 2, t: { ka: "ადგილის დაჯავშნა", en: "Book the venue", ru: "Забронировать место" } },
  { m: 1, t: { ka: "მოსაწვევის ბმულის გაგზავნა", en: "Send the invitation link", ru: "Разослать ссылку-приглашение" } },
  { m: 1, t: { ka: "ფოტოგრაფის შერჩევა", en: "Choose a photographer", ru: "Выбрать фотографа" } },
  { m: 0, t: { ka: "ზუსტი რაოდენობის შეტყობინება", en: "Give the final headcount", ru: "Сообщить точное число гостей" } },
];

const CORPORATE: Task[] = [
  { m: 3, t: { ka: "ბიუჯეტის დამტკიცება ხელმძღვანელობასთან", en: "Get the budget approved", ru: "Согласовать бюджет с руководством" } },
  { m: 2, t: { ka: "რესტორნის / დარბაზის დაჯავშნა", en: "Book the restaurant / venue", ru: "Забронировать ресторан / зал" } },
  { m: 2, t: { ka: "წამყვანისა და მუსიკის შერჩევა", en: "Choose a host and music", ru: "Выбрать ведущего и музыку" } },
  { m: 1, t: { ka: "მოსაწვევის ბმულის გაგზავნა თანამშრომლებისთვის", en: "Send the invitation link to the team", ru: "Разослать ссылку-приглашение сотрудникам" } },
  { m: 1, t: { ka: "ტრანსპორტის ორგანიზება", en: "Arrange transport", ru: "Организовать транспорт" } },
  { m: 1, t: { ka: "დაჯილდოებისა და სიტყვების გეგმა", en: "Plan awards and speeches", ru: "Подготовить награждение и речи" } },
  { m: 0, t: { ka: "ზუსტი რაოდენობის შეტყობინება რესტორნისთვის", en: "Give the final headcount to the venue", ru: "Сообщить ресторану точное число гостей" } },
];

const BUDGET: Record<"wedding" | "birthday" | "corporate" | "generic", L10n[]> = {
  wedding: [
    { ka: "რესტორანი", en: "Restaurant", ru: "Ресторан" },
    { ka: "ფოტო და ვიდეო", en: "Photo & video", ru: "Фото и видео" },
    { ka: "მუსიკა", en: "Music", ru: "Музыка" },
    { ka: "კაბა და კოსტიუმი", en: "Dress & suit", ru: "Платье и костюм" },
    { ka: "ყვავილები და დეკორი", en: "Flowers & decor", ru: "Цветы и декор" },
    { ka: "ბეჭდები", en: "Rings", ru: "Кольца" },
  ],
  birthday: [
    { ka: "გასართობი ცენტრი", en: "Entertainment center", ru: "Развлекательный центр" },
    { ka: "ანიმატორი", en: "Animator", ru: "Аниматор" },
    { ka: "ტორტი", en: "Cake", ru: "Торт" },
    { ka: "დეკორი და ბუშტები", en: "Decor & balloons", ru: "Декор и шары" },
  ],
  corporate: [
    { ka: "რესტორანი / კეიტერინგი", en: "Restaurant / catering", ru: "Ресторан / кейтеринг" },
    { ka: "წამყვანი და მუსიკა", en: "Host & music", ru: "Ведущий и музыка" },
    { ka: "დეკორი და ბრენდინგი", en: "Decor & branding", ru: "Декор и брендинг" },
    { ka: "ტრანსპორტი", en: "Transport", ru: "Транспорт" },
    { ka: "საჩუქრები და დაჯილდოება", en: "Gifts & awards", ru: "Подарки и награды" },
  ],
  generic: [
    { ka: "ადგილი და კვება", en: "Venue & food", ru: "Место и питание" },
    { ka: "ფოტოგრაფი", en: "Photographer", ru: "Фотограф" },
    { ka: "დეკორი", en: "Decor", ru: "Декор" },
  ],
};

const kind = (type: EventType) =>
  type === "wedding" || type === "engagement" ? "wedding" : type === "birthday" ? "birthday" : type === "corporate" ? "corporate" : "generic";

export function defaultChecklist(type: EventType, locale: Locale) {
  const list = { wedding: WEDDING, birthday: BIRTHDAY, corporate: CORPORATE, generic: GENERIC }[kind(type)];
  return list.map((c) => ({ title: pick(c.t, locale), monthsBefore: c.m, done: false }));
}

export function defaultBudget(type: EventType, locale: Locale) {
  return BUDGET[kind(type)].map((b) => ({ title: pick(b, locale), planned: 0, spent: 0 }));
}
