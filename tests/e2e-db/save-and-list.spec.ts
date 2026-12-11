import { randomInt, randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { test } from "./pilot-fixture";
import pg from "pg";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";

test.use({ timezoneId: "America/Los_Angeles" });

test("브라우저에서 실제로 저장한 거래를 해당 월에만 표시합니다", async ({ page, ownerId }) => {
  const databaseUrl = requireE2eDatabaseUrl(process.env.SPENDWISE_E2E_DATABASE_URL);
  const db = new pg.Client({ connectionString: databaseUrl });
  const memo = `playwright-${randomUUID()}`;
  const amount = randomInt(1_000_000, 100_000_000);
  const formattedAmount = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" }).format(amount);

  await db.connect();
  let verifiedTestDatabase = false;
  try {
    expect((await db.query("SELECT current_database() AS name")).rows[0].name).toBe(new URL(databaseUrl).pathname.slice(1));
    verifiedTestDatabase = true;
    await page.goto("/transactions/new");
    await page.getByLabel("금액 (원)").fill(String(amount));
    await page.getByLabel("유형").selectOption("EXPENSE");
    await page.getByLabel("거래일").fill("2038-02-01");
    await page.getByLabel("카테고리").selectOption("FOOD");
    await page.getByLabel("메모 (선택)").fill(memo);
    await page.getByRole("button", { name: "거래 저장" }).click();
    await expect(page.getByRole("status")).toHaveText("거래를 저장했습니다.");

    const { rows } = await db.query('SELECT date::text AS date, amount FROM "Transaction" WHERE memo = $1 AND "ownerId" = $2', [memo, ownerId]);
    expect(rows).toEqual([{ date: "2038-02-01", amount }]);

    await page.getByRole("link", { name: "월별 거래 목록 보기" }).click();
    const month = page.getByLabel("조회 월");
    const lookup = page.getByRole("button", { name: "조회" });
    const row = page.getByRole("row").filter({
      has: page.getByRole("cell", { name: formattedAmount, exact: true }),
    });
    await month.fill("2038-02");
    await lookup.click();
    await expect(page).toHaveURL(/month=2038-02$/);
    await expect(row.getByRole("cell", { name: "2038-02-01" })).toBeVisible();
    await expect(row.getByRole("cell", { name: "지출" })).toBeVisible();
    await expect(row.getByRole("cell", { name: "식비" })).toBeVisible();

    await month.fill("2038-01");
    await lookup.click();
    await expect(page).toHaveURL(/month=2038-01$/);
    await expect(row).toHaveCount(0);
  } finally {
    try {
      if (verifiedTestDatabase) await db.query('DELETE FROM "Transaction" WHERE memo = $1 AND "ownerId" = $2', [memo, ownerId]);
    } finally {
      await db.end();
    }
  }
});
