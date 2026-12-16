# Event planning & marketplace platform: MVP spec (v2)

Working name: **"გვეწვიე"** ("come visit us"; Latin spelling "gvewvie" in technical names) (set in `src/lib/config.ts`). It's a Zola-style platform for Georgian weddings, birthdays and other celebrations.

## Stack and data
- Next.js 16 (App Router) + TypeScript + Tailwind + shadcn/ui, ready for Vercel.
- **No database yet.** All reads and writes go through `src/lib/dataService.ts`. Under it sits a storage adapter (`src/lib/data/store.ts`) that keeps everything in `data/data.json`:
  - Locally, changes are written to that file.
  - On Vercel the disk is read-only, so changes live in server memory and reset when the app redeploys or restarts.
  - MongoDB will replace the adapter later; UI and actions won't change.
- Auth: email + password, JWT in an httpOnly cookie, plus one-click demo sign-in. User types already allow a Google provider later.
- Languages: Georgian is the default; English and Russian are kept.
- Look: cream background, white cards, gold/champagne with sage and terracotta accents, mobile-first.

## Roles
- **Host:** creates any number of events, manages guests, the package calculator, budget, checklist and selected services.
- **Vendor:** edits their own business page. It's listed only after admin approval. Can request paid "featured" placement.
- **Admin:** approves vendors, turns on featured placement and paid event plans, hides reviews, manages categories.

## Event types
Wedding, birthday (including children's), christening / engagement, corporate party (კორპორატიული წვეულება; the gift fund starts switched off), other. The gift block is called "თაფლობის თვის ყულაბა" for weddings and "საჩუქრის ყულაბა" for others; the host can rename it.

## Public invitation: `/invite/:eventId` (one link per event)
- Shows the title, date and time, place with a map button, the host's message and the timeline (წვეულების განრიგი).
- Gift block: bank (TBC / Bank of Georgia), IBAN and holder, with a "ანგარიშის კოპირება" button and a confirmation toast.
- Smart RSVP:
  - First and last name are required: at least 2 words, letters only (Georgian, Latin or Cyrillic), with gibberish and repeated characters blocked.
  - Status: მოვდივარ / ალბათ მოვალ / არ მოვდივარ.
  - "+ ოჯახის წევრის / სტუმრის დამატება": up to 5 more people, each with a name and an age group (adult, child 0–3, child 4–10, teen 11+).
  - Optional note. There is no allergens field.
  - Duplicate protection: a device id is kept in localStorage, so a second submission from the same device updates the earlier answer.
- PRO events also show a shared photo album with a QR code, where guests upload photos.
- Carpooling: not in this version.

## Host dashboard: `/dashboard`
- An event list and an event switcher; each event has its own settings, link and data.
- KPI cards: confirmed, maybe, declined, total adults, total children (by age group).
- Guest table: filters by status, age group and search. Columns: name, family/group tag, status, age group, note, time.
- Manual guest entry, status change and one-click delete. Excel export.
- Package calculator:
  - Inputs: base price, included adults and children, price per extra adult and child, and a switch to count "maybe" answers.
  - The total updates live. A warning banner appears when the limit is exceeded, or when only 2 or fewer places are left.
- Printable summary for the venue manager: headcount, children by age, timeline and selected services. It can be shared through a read-only link.
- PRO tabs: shared photo album (QR and gallery) and automatic reminders (preview only).
- Also kept from v1: budget, checklist, selected services ("დაამატე ჩემს ღონისძიებაში"), favorite vendors.

## Plans (one-time payment per event)
| Plan | Guests | PRO (album, video, reminders) | Price |
|---|---|---|---|
| Free | 30 people | — | 0₾ |
| Premium 100 | 100 | ✓ | 49₾ |
| Premium 250 | 250 | ✓ | 89₾ |
| Unlimited | ∞ | ✓ | 129₾ |

The count includes every person in "attending" and "maybe" answers, family members too. RSVPs past the limit are still accepted and the host always sees every reply; over the limit, Excel export is locked until they upgrade (the photo album is PRO-only anyway). Payment is a bank transfer that the admin confirms.

## Marketplace
- Categories: restaurants & venues, kids entertainment centers, flowers & decor, handmade candles & wedding accessories, bridal & wedding dress shops (საქორწილო კაბების მაღაზიები), beauty salons, photo & video. Admin can add more.
- Vendor cards show the cover, title, category, price range, short description and a "დეტალურად / არჩევა" button.
- Vendor mini-page: gallery, list of services with prices, contact buttons, "დაამატე ჩემს ღონისძიებაში", reviews, favorite.
- "ბიზნესისთვის" page: free basic listing vs. paid featured placement.
