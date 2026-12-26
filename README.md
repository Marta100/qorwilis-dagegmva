# გვეწვიე (Gvewvie) — event planning & marketplace for Georgia

Weddings, birthdays, christenings and other celebrations: invitations with smart RSVP, guest list,
package calculator, a printable summary for the venue manager, a gift fund and a vendor marketplace.
UI in Georgian (default) and English. Spec: [MVP_SPEC.md](MVP_SPEC.md).

## Run locally

```bash
npm install
cp .env.example .env.local   # then set JWT_SECRET, MONGODB_URI (and ADMIN_EMAIL / ADMIN_PASSWORD for the admin panel)
npm run dev
```

Open http://localhost:3000/register to create an account. The admin signs in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`
from the environment.

## Data
Every page and action goes through [src/lib/dataService.ts](src/lib/dataService.ts). Under it,
[src/lib/data/store.ts](src/lib/data/store.ts) picks the storage:

| `MONGODB_URI` | Writes go to |
|---|---|
| set | MongoDB ([src/lib/data/mongo.ts](src/lib/data/mongo.ts)), database `MONGODB_DB` (default `gvewvie`) |
| not set, local | `data/data.json` |
| not set, Vercel | server memory — per instance, reset on redeploy (don't run production this way) |

On first connect MongoDB gets a unique index on `users.email` and the 7 service categories from `data/data.json`.

Photos: Cloudinary when its keys are set, otherwise `data/uploads/` (served at `/files/…`).
Deleted album photos, replaced covers and removed vendor photos are deleted from storage too; on Cloudinary this needs all three keys.

## Deploy to Vercel
1. Import the GitHub repo in Vercel.
2. Add `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, the `CLOUDINARY_*` keys and the `PLATFORM_*` bank details.
   In MongoDB Atlas → Network Access, allow `0.0.0.0/0` (Vercel has no fixed IPs).
3. Deploy.

## Where things are
- `src/app/(site)/` — pages with header and footer: landing, marketplace, vendor page, pricing, auth, host dashboard, vendor panel, admin
- `src/app/invite/[eventId]` — public invitation with smart RSVP; `/album` — guest photo upload (PRO)
- `src/app/summary/[token]` — read-only, printable summary for the venue manager
- `src/app/actions/` — server actions (auth, events, rsvp, catalog, vendor, admin)
- `src/lib/stats.ts` — guest counts by status and age, package calculator, free-plan limit
- `src/lib/validation.ts` — name validation shared by the RSVP form and the server
- `src/lib/i18n/` — ka / en dictionaries

## Checks
```bash
npm run typecheck && npm run lint && npm run check
npm run test:e2e   # builds, then runs the browser tests in installed Chrome with throwaway data (never the real database)
```
Set `E2E_MONGODB_URI` to a test cluster to run the browser tests on MongoDB, in the database `gvewvie_e2e`.
`npx tsx scripts/seed-test-user.ts` puts one marked test user there; `--remove` takes it out.
Upgrading the MongoDB driver: [docs/mongodb-7-upgrade.md](docs/mongodb-7-upgrade.md).
