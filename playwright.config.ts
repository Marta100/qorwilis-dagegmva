import { defineConfig } from "@playwright/test";

const PORT = 3100;

// Runs against a production build with throwaway data: no Cloudinary, no Google, no real admin account.
// Data lives in memory, unless E2E_MONGODB_URI names a test cluster: then in its "gvewvie_e2e" database.
export default defineConfig({
  testDir: "e2e",
  outputDir: "node_modules/.cache/playwright",
  workers: 5,
  fullyParallel: true,
  timeout: 75_000,
  expect: { timeout: 8_000 },
  use: { baseURL: `http://localhost:${PORT}`, channel: "chrome", trace: "retain-on-failure", viewport: { width: 1440, height: 900 } },
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/pricing`,
    // Never attach to a server someone else started: it could be using the real database.
    reuseExistingServer: false,
    env: {
      // Empty strings win over .env.local, which Next.js would otherwise load.
      MONGODB_URI: process.env.E2E_MONGODB_URI ?? "",
      MONGODB_DB: "gvewvie_e2e",
      DATA_MODE: "memory",
      CLOUDINARY_CLOUD_NAME: "",
      CLOUDINARY_API_KEY: "",
      CLOUDINARY_API_SECRET: "",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
      APP_URL: `http://localhost:${PORT}`,
      JWT_SECRET: "e2e-only-secret-e2e-only-secret-e2e-only",
      CRON_SECRET: "e2e-only-cron-secret",
      ADMIN_EMAIL: "admin@example.test",
      ADMIN_PASSWORD: "e2e-only-admin",
    },
  },
});
