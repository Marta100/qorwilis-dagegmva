import { pick, type EventType, type L10n, type Locale } from "./config";

type Task = { m: number; t: L10n };

// Pre-filled checklists, by months before the event.
const WEDDING: Task[] = [
  { m: 12, t: { ka: "ბიუჯეტის განსაზღვრა", en: "Set the budget" } },
  { m: 12, t: { ka: "სტუმრების სავარაუდო სიის შედგენა", en: "Draft the guest list" } },
  { m: 10, t: { ka: "რესტორნის / დარბაზის დაჯავშნა", en: "Book the restaurant / venue" } },
  { m: 10, t: { ka: "ეკლესიისა და მღვდლის შეთანხმება ჯვრისწერისთვის", en: "Arrange the church and priest" } },
  { m: 9, t: { ka: "ფოტოგრაფისა და ვიდეოგრაფის დაჯავშნა", en: "Book photographer and videographer" } },
  { m: 6, t: { ka: "კაბისა და კოსტიუმის შერჩევა", en: "Choose dress and suit" } },
  { m: 6, t: { ka: "მეჯვარეების არჩევა", en: "Choose the mejvare (best man / maid of honor)" } },
  { m: 5, t: { ka: "იუსტიციის სახლში ხელმოწერის დაჯავშნა", en: "Book civil registration at the Public Service Hall" } },
  { m: 4, t: { ka: "გვირგვინებისა და სანთლების შეკვეთა", en: "Order crowns and candles" } },
  { m: 3, t: { ka: "მოსაწვევის ბმულის გაგზავნა", en: "Send the invitation link" } },
  { m: 3, t: { ka: "თამადის შერჩევა", en: "Choose the tamada (toastmaster)" } },
  { m: 2, t: { ka: "ყვავილებისა და დეკორის შეთანხმება", en: "Arrange flowers and decor" } },
  { m: 1, t: { ka: "მენიუს დამტკიცება", en: "Confirm the menu" } },
  { m: 0, t: { ka: "საბოლოო რაოდენობის შეტყობინება რესტორნისთვის", en: "Give the final headcount to the venue" } },
];

const BIRTHDAY: Task[] = [
  { m: 2, t: { ka: "ბიუჯეტისა და სტუმრების რაოდენობის განსაზღვრა", en: "Set budget and guest count" } },
  { m: 2, t: { ka: "გასართობი ცენტრის / დარბაზის დაჯავშნა", en: "Book the entertainment center / venue" } },
  { m: 1, t: { ka: "მოსაწვევის ბმულის გაგზავნა მშობლებისთვის", en: "Send the invitation link to parents" } },
  { m: 1, t: { ka: "ანიმატორის / შოუს შერჩევა", en: "Choose an animator / show" } },
  { m: 1, t: { ka: "ტორტის შეკვეთა", en: "Order the cake" } },
  { m: 0, t: { ka: "საჩუქრების და დეკორის მომზადება", en: "Prepare favors and decor" } },
  { m: 0, t: { ka: "ზუსტი რაოდენობის შეტყობინება ცენტრისთვის", en: "Give the final headcount to the venue" } },
];

const GENERIC: Task[] = [
  { m: 3, t: { ka: "ბიუჯეტის განსაზღვრა", en: "Set the budget" } },
  { m: 2, t: { ka: "ადგილის დაჯავშნა", en: "Book the venue" } },
  { m: 1, t: { ka: "მოსაწვევის ბმულის გაგზავნა", en: "Send the invitation link" } },
  { m: 1, t: { ka: "ფოტოგრაფის შერჩევა", en: "Choose a photographer" } },
  { m: 0, t: { ka: "ზუსტი რაოდენობის შეტყობინება", en: "Give the final headcount" } },
];

const CORPORATE: Task[] = [
  { m: 3, t: { ka: "ბიუჯეტის დამტკიცება ხელმძღვანელობასთან", en: "Get the budget approved" } },
  { m: 2, t: { ka: "რესტორნის / დარბაზის დაჯავშნა", en: "Book the restaurant / venue" } },
  { m: 2, t: { ka: "წამყვანისა და მუსიკის შერჩევა", en: "Choose a host and music" } },
  { m: 1, t: { ka: "მოსაწვევის ბმულის გაგზავნა თანამშრომლებისთვის", en: "Send the invitation link to the team" } },
  { m: 1, t: { ka: "ტრანსპორტის ორგანიზება", en: "Arrange transport" } },
  { m: 1, t: { ka: "დაჯილდოებისა და სიტყვების გეგმა", en: "Plan awards and speeches" } },
  { m: 0, t: { ka: "ზუსტი რაოდენობის შეტყობინება რესტორნისთვის", en: "Give the final headcount to the venue" } },
];

const BUDGET: Record<"wedding" | "birthday" | "corporate" | "generic", L10n[]> = {
  wedding: [
    { ka: "რესტორანი", en: "Restaurant" },
    { ka: "ფოტო და ვიდეო", en: "Photo & video" },
    { ka: "მუსიკა", en: "Music" },
    { ka: "კაბა და კოსტიუმი", en: "Dress & suit" },
    { ka: "ყვავილები და დეკორი", en: "Flowers & decor" },
    { ka: "ბეჭდები", en: "Rings" },
  ],
  birthday: [
    { ka: "გასართობი ცენტრი", en: "Entertainment center" },
    { ka: "ანიმატორი", en: "Animator" },
    { ka: "ტორტი", en: "Cake" },
    { ka: "დეკორი და ბუშტები", en: "Decor & balloons" },
  ],
  corporate: [
    { ka: "რესტორანი / კეიტერინგი", en: "Restaurant / catering" },
    { ka: "წამყვანი და მუსიკა", en: "Host & music" },
    { ka: "დეკორი და ბრენდინგი", en: "Decor & branding" },
    { ka: "ტრანსპორტი", en: "Transport" },
    { ka: "საჩუქრები და დაჯილდოება", en: "Gifts & awards" },
  ],
  generic: [
    { ka: "ადგილი და კვება", en: "Venue & food" },
    { ka: "ფოტოგრაფი", en: "Photographer" },
    { ka: "დეკორი", en: "Decor" },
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
