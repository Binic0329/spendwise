import { defineConfig } from "@playwright/test";
import { config } from "dotenv";
import { requireTestDatabaseUrl } from "./scripts/test-database.mjs";
import baseConfig, { webServer } from "./playwright.config";

config({ quiet: true });
const databaseUrl = requireTestDatabaseUrl(process.env.TEST_DATABASE_URL);

export default defineConfig({
  ...baseConfig,
  testDir: "./tests/e2e-db",
  webServer: {
    ...webServer,
    // Point the app at the same isolated database that the test checks.
    env: { DATABASE_URL: databaseUrl },
  },
});
