import { randomBytes } from "node:crypto";
import { expect, test as base } from "@playwright/test";
import pg from "pg";
import { createPilotAccount } from "../../scripts/pilot-accounts.mjs";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";

export const test = base.extend<{ ownerId: string }>({
  ownerId: async ({ context }, run) => {
    const db = new pg.Client({ connectionString: requireE2eDatabaseUrl(process.env.SPENDWISE_E2E_DATABASE_URL) });
    const username = `e2e-${randomBytes(8).toString("hex")}`;
    const password = randomBytes(18).toString("hex");
    await db.connect();
    try {
      const ownerId = await createPilotAccount(db, { username, password });
      if (!ownerId) throw new Error("Could not create isolated test account.");

      try {
        await db.query('DELETE FROM "RateLimit"');
        const login = await context.request.post("/api/auth/sign-in/username", {
          headers: { Origin: process.env.BETTER_AUTH_URL! },
          data: { username, password },
        });
        expect(login.ok()).toBe(true);
        await run(ownerId);
      } finally {
        await db.query('DELETE FROM "Transaction" WHERE "ownerId" = $1', [ownerId]);
        await db.query('DELETE FROM "User" WHERE id = $1', [ownerId]);
      }
    } finally {
      await db.end();
    }
  },
  page: async ({ page, ownerId }, run) => {
    if (!ownerId) throw new Error("Test account required.");
    await run(page);
  },
});
