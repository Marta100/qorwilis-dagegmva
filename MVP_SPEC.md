# Wedding planning platform: MVP spec

Working name: **"Kulaba"** (placeholder, set in one config file). It's a Zola-style platform adapted to Georgia.

## Stack
- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, deployed on Vercel
- MongoDB Atlas via Mongoose
- Auth: email + password, JWT in an httpOnly cookie (Google sign-in later)
- Media: Cloudinary (vendor galleries, invitation cover photos, premium videos)
- i18n: Georgian (default), English, Russian
- Style: elegant and light, with cream/ivory, gold accents and serif headings
- Secrets go in `.env.local`. `.env.example` lists the keys: `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`

## Roles
| Role | How created | Can do |
|---|---|---|
| Couple | Sign up | One wedding per account (shared login), invitations, RSVPs, kulaba, favorites, reviews, budget, checklist |
| Vendor | Sign up | Edit own profile. The listing is public only after admin approval. Listing is free |
| Admin | Seed script (email from .env) | Approve vendors, hide reviews, activate premium plans, manage categories |

## Vendor catalog
- Categories (admin can add more): restaurants/banquet halls, beauty salons, flower shops, handmade candles, handmade crowns, photographers, videographers, civil ceremony venues (Public Service Hall), photo-shoot locations, music/bands, dresses and suits, cakes, decor
- Profile: photo gallery, starting price ("from X₾"), description in ka/en/ru (ka required), city/region, address + Google Maps, guest capacity (venues), phone + WhatsApp + Viber links
- Filters: city/region, price range, guest capacity, text search
- Couples can save favorites
- Reviews: any logged-in couple can post a 1–5 rating + text. Admin can hide reviews

## Invitations and RSVP
- The couple sets up their wedding: names, date, template (3–4 designs), cover photo, venue/map links, event schedule (e.g. church 14:00, reception 18:00), RSVP deadline
- **One personal link per invitation.** It covers a guest or family with "up to N people". The couple sends it through WhatsApp/Viber/Messenger
- RSVP: coming / not coming, number of people (≤ N), message to the couple. Guests can change the answer until the deadline
- Dashboard: totals (invited / coming / declined / no answer / headcount), messages, Excel export

## Kulaba (wedding fund)
- Shown on every invitation: the couple's IBAN (+ bank name, account holder) with a copy button. Guests transfer from their own bank app, and no money passes through the platform
- Optional: a guest can note "I sent X₾" + a wish. This is unverified and only the couple sees it

## Plans (one-time payment per wedding)
| Plan | Invitation links | Video upload | Price |
|---|---|---|---|
| Free | 20 | — | 0₾ |
| Premium 100 | 100 | ✓ | 49₾ |
| Premium 250 | 250 | ✓ | 89₾ |
| Unlimited | ∞ | ✓ | 129₾ |

- Payment for the MVP: the couple pays by bank transfer and the admin activates the plan in the admin panel. A payment gateway comes later
- Premium: the couple uploads a favorite video (Cloudinary) that plays on the invitation

## Planning tools
- Budget: categories with planned and spent amounts in ₾, plus totals
- Checklist: Georgian wedding tasks pre-filled by month before the wedding. Tasks can be ticked, edited and added

## Seed
- `npm run seed` creates the admin, the categories and fictional demo vendors. Demo vendors are flagged and can be removed with `npm run seed:clear-demo`

## Later (not MVP)
Google sign-in, BOG/TBC payment gateway, paid "featured" vendor placement, email/SMS sending, partner second login, online booking.
