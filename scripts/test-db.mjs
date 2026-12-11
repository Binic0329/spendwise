import { randomBytes } from "node:crypto";
import { config } from "dotenv";
import { spawnSync } from "node:child_process";
import { requireTestDatabaseUrl } from "./test-database.mjs";

config({ quiet: true });
let databaseUrl;
try {
  databaseUrl = requireTestDatabaseUrl(process.env.TEST_DATABASE_URL);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  TEST_DATABASE_URL: databaseUrl,
  BETTER_AUTH_URL: "http://localhost",
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
  TZ: "America/Los_Angeles",
};
for (const args of [
  ["node_modules/prisma/build/index.js", "migrate", "deploy"],
  ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.integration.config.mts"],
]) {
  const result = spawnSync(process.execPath, args, { env, stdio: "inherit" });
  if (result.error || result.status !== 0) {
    console.error("Database verification failed. Check the local configuration; do not share unredacted logs.");
    process.exit(result.status ?? 1);
  }
}
