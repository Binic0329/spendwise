import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { config } from "dotenv";
import pg from "pg";
import { requireTestDatabaseUrl } from "./test-database.mjs";

config({ quiet: true });

async function run() {
  const baseUrl = requireTestDatabaseUrl(process.env.TEST_DATABASE_URL);
  const name = `spendwise_test_e2e_${randomUUID().replaceAll("-", "")}`;
  const databaseUrl = new URL(baseUrl);
  databaseUrl.pathname = `/${name}`;
  const admin = new pg.Client({ connectionString: baseUrl, connectionTimeoutMillis: 5000 });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE "${name}" TEMPLATE template0`);
    try {
      const env = {
        ...process.env,
        DATABASE_URL: databaseUrl.href,
        SPENDWISE_E2E_DATABASE_URL: databaseUrl.href,
        BETTER_AUTH_URL: "http://127.0.0.1:3100",
        BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
      };
      for (const args of [
        ["node_modules/prisma/build/index.js", "migrate", "deploy"],
        ["node_modules/@playwright/test/cli.js", "test", "--config", "playwright.database.config.ts", ...process.argv.slice(2)],
      ]) {
        const result = spawnSync(process.execPath, args, { env, stdio: "inherit" });
        if (result.error || result.status !== 0) return result.status ?? 1;
      }
      return 0;
    } finally {
      // Only the database created by this invocation is eligible for cleanup.
      await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
    }
  } finally {
    await admin.end();
  }
}

try {
  process.exitCode = await run();
} catch {
  console.error("Database browser tests could not provision or clean up an isolated database. Check the loopback test database connection and CREATE DATABASE permissions.");
  process.exitCode = 1;
}
