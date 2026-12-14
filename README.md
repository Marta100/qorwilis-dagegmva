# Kulaba — wedding planning for Georgia

A Next.js 16 + MongoDB MVP. It includes a vendor catalog, invitations with RSVP, a "სუფრისთვის კულაბა" (wedding fund), plans, a budget and a checklist. The product spec is in [MVP_SPEC.md](MVP_SPEC.md).

## Run locally (no database needed)

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`. Fill in `JWT_SECRET`, and `ADMIN_EMAIL` / `ADMIN_PASSWORD` if you want an admin account. Leave `MONGODB_URI` empty.
3. Run `npm run dev` and open http://localhost:3000.

With `MONGODB_URI` empty, all data lives in **`data/data.json`**, which already contains mock data. To recreate the mock data, run `npm run seed`. To remove it, run `npm run seed:clear-demo`.

### Mock accounts

The mock logins are `couple@kulaba.test` (a couple with a filled-in wedding and 8 guests), `vendor@kulaba.test` (a vendor whose profile waits for approval) and three more couples who left reviews. They all use the `DEMO_PASSWORD` set in `scripts/seed.ts`. The admin account comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env.local`.

To open a guest invitation without logging in, go to http://localhost:3000/i/demo-beridze. Other guest codes are in `scripts/seed.ts`.

## Storage drivers

All database access goes through `src/lib/data`, which picks the driver automatically:

| Driver | When | Use for |
|---|---|---|
| `json` (`data/data.json`) | `MONGODB_URI` is empty | Local development, demos |
| `mongo` (MongoDB via Mongoose) | `MONGODB_URI` is set | Production on Vercel |

The JSON file can't be used on Vercel, because the server's disk there is read-only and isn't shared between instances.

## Deploy to Vercel

1. Create a free MongoDB Atlas cluster. Under Network Access, allow `0.0.0.0/0`, because Vercel's IP addresses change.
2. Create a Cloudinary account and copy the cloud name, API key and API secret.
3. Push this folder to GitHub, then import the repository in Vercel.
4. In Vercel, add every key from `.env.example` under Settings → Environment Variables.
5. Deploy. Then run `npm run seed` once from your computer, with `MONGODB_URI` pointing at Atlas. This also creates the mock accounts. Run `npm run seed:clear-demo` before going live.

## Where things are

| Area | Path |
|---|---|
| Brand name, plans and prices, cities, categories | `src/lib/config.ts` |
| Translations (ka / en / ru) | `src/lib/i18n/{ka,en,ru}.ts` |
| Data layer (JSON / MongoDB drivers) | `src/lib/data/*` |
| Mongoose schemas (Mongo driver) | `src/models/index.ts` |
| JWT auth (httpOnly cookie) and route protection | `src/lib/jwt.ts`, `src/lib/auth.ts`, `src/proxy.ts` |
| Server actions | `src/app/actions/*` |
| Couple dashboard | `src/app/dashboard/*` |
| Public invitation page | `src/app/i/[token]` |
| Vendor panel / admin panel | `src/app/vendor-panel`, `src/app/admin` |
| Cloudinary signed uploads | `src/app/api/upload/sign`, `src/components/uploader.tsx` |

## Notes

- **Kulaba money flow:** guests transfer money straight to the couple's IBAN. No money passes through the platform, so no payment license is needed.
- **Premium plans:** in the MVP the couple pays by bank transfer and the admin activates the plan under `/admin`.
- **Uploads without Cloudinary:** if the Cloudinary keys are empty, the uploader asks for a pasted file URL instead.
