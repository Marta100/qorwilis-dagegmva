# გვეწვიე (Gvewvie) — event planning & marketplace for Georgia

Weddings, birthdays, christenings and other celebrations: invitations with smart RSVP, guest list,
package calculator, a printable summary for the venue manager, a gift fund and a vendor marketplace.
UI in Georgian (default), English and Russian. Spec: [MVP_SPEC.md](MVP_SPEC.md).

## Run locally (no database needed)

```bash
npm install
cp .env.example .env.local   # then set JWT_SECRET (and ADMIN_EMAIL / ADMIN_PASSWORD for the admin panel)
npm run seed                 # optional: rebuild data/data.json with fresh Georgian mock data
npm run dev
```

Open http://localhost:3000 and use **დემო მასპინძელი** / **დემო ბიზნესი** on the sign-in page.

### Mock data
`npm run seed` rewrites `data/data.json` and draws mock images into `public/mock/`:
18 vendors in 7 categories (including bridal dress shops), a host with three events (a wedding and a corporate party on the 100-guest plan, and a
child's birthday on the free plan, already at its 30-guest limit), 34 RSVPs with family members,
reviews and album photos. Mock accounts end in `@gvewvie.test`; their password is `DEMO_PASSWORD` in
[scripts/seed.ts](scripts/seed.ts). The admin signs in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from the environment.

## Data
Every page and action goes through [src/lib/dataService.ts](src/lib/dataService.ts). Under it,
[src/lib/data/store.ts](src/lib/data/store.ts) keeps everything in `data/data.json`:

| Where | Writes go to |
|---|---|
| Local (`npm run dev`) | `data/data.json` |
| Vercel | server memory (read-only disk) — reset on every redeploy / cold start |

Moving to MongoDB later means replacing `store.ts` with a MongoDB implementation of the same `Repo` interface
([src/lib/data/types.ts](src/lib/data/types.ts)); nothing else changes.

Photos: Cloudinary when its keys are set, otherwise `data/uploads/` (served at `/files/…`).

## Deploy to Vercel
1. Import the GitHub repo in Vercel.
2. Add `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, the `CLOUDINARY_*` keys and the `PLATFORM_*` bank details.
3. Deploy. Remember: data changes on Vercel live in memory only until MongoDB is connected.

## Where things are
- `src/app/(site)/` — pages with header and footer: landing, marketplace, vendor page, pricing, auth, host dashboard, vendor panel, admin
- `src/app/invite/[eventId]` — public invitation with smart RSVP; `/album` — guest photo upload (PRO)
- `src/app/summary/[token]` — read-only, printable summary for the venue manager
- `src/app/actions/` — server actions (auth, events, rsvp, catalog, vendor, admin)
- `src/lib/stats.ts` — guest counts by status and age, package calculator, free-plan limit
- `src/lib/validation.ts` — name validation shared by the RSVP form and the server
- `src/lib/i18n/` — ka / en / ru dictionaries

## Checks
```bash
npm run typecheck && npm run lint && npm run build
```
