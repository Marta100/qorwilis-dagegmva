# Upgrading the `mongodb` driver from 6.22 to 7

Status: **not applied**. The site still uses 6.22, because no test database was available to prove the upgrade.

## Why
`npm audit` reports two problems in 6.22, and no 6.x release fixes them:

- [GHSA-qmhq-mh7j-xr7c](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c): `mongodb+srv://` host validation, fixed in 7.8.0
- [GHSA-c5cf-gf4q-92vj](https://github.com/advisories/GHSA-c5cf-gf4q-92vj): OIDC sign-in, fixed in 7.9.0 (this site does not use OIDC)

So install 7.9.0 or later. Version 7.10.1 was the newest 7.x when this was written.

## What is already known
Checked with 7.10.1 in a separate folder, against a small local stand-in for a MongoDB server (not a real one):

- `src/lib/data/mongo.ts` passes the type check without changes.
- `scripts/check-mongo-store.ts` and `scripts/seed-test-user.ts` pass.

From the [7.0.0 change list](https://github.com/mongodb/node-mongodb-native/blob/main/etc/notes/CHANGES_7.0.0.md):

- Node.js 20.19 or later is required. Check Vercel → Settings → Build and Deployment → Node.js Version.
- Cursors no longer ask for 1000 documents per batch. Results are the same; very long lists may load differently.
- Removed options (`useNewUrlParser`, `useUnifiedTopology` and others) are not used here.
- `MONGODB-AWS` sign-in changed. It matters only if the connection string uses it.

The change is to the driver, not to stored data: there is no data migration, and going back is only a package change.

## Steps
Use a test cluster (a free Atlas M0 is enough), not the one that holds real data. Put its address in `E2E_MONGODB_URI`.

1. Start a branch: `git switch -c mongodb-7`
2. `npm install mongodb@^7.9.0`
3. `npm run typecheck && npm run lint && npm run check`
4. Set `MONGODB_URI` to the **test** cluster in the shell, then run `npx tsx scripts/check-mongo-store.ts`.
   It creates a database called `gvewvie_check` and deletes it at the end.
5. Set `E2E_MONGODB_URI` to the test cluster, then run `npm run test:e2e`. Data goes to the database `gvewvie_e2e`.
6. Without the Cloudinary keys, upload a photo and open it again. Photos are stored as binary data, which the stand-in did not cover.
7. Deploy the branch as a Vercel preview whose `MONGODB_URI` is the test cluster. Sign up, sign in, and open an invitation.
8. Merge, then watch the Vercel runtime logs for `MongoServerSelectionError`.

## Going back
`npm install mongodb@6.22.0`, or use Vercel's Instant Rollback.
