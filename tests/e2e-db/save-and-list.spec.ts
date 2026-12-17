import { randomInt, randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { test } from "./pilot-fixture";
import pg from "pg";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  timezoneId: "America/Los_Angeles",
});

test("모바일 브라우저에서 실제로 저장한 거래를 해당 월에만 표시합니다", async ({ page, ownerId }) => {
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
    await page.getByRole("radio", { name: "지출" }).check();
    await page.getByLabel("거래일").fill("2038-02-01");
    await page.getByRole("combobox", { name: "카테고리" }).tap();
    await page.getByRole("option", { name: "식비", exact: true }).tap();
    await page.getByLabel("메모 (선택)").fill(memo);
    await page.getByRole("button", { name: "거래 저장" }).click();
    // 2038 is after today, so the form asks once before saving.
    await page.getByRole("button", { name: "이 날짜로 저장" }).tap();
    await expect(page).toHaveURL(/\/transactions\?month=2038-02$/);
    await expect(page.getByText("거래를 저장했습니다.")).toBeInViewport();

    const { rows } = await db.query('SELECT date::text AS date, amount FROM "Transaction" WHERE memo = $1 AND "ownerId" = $2', [memo, ownerId]);
    expect(rows).toEqual([{ date: "2038-02-01", amount }]);

    const month = page.getByLabel("조회 월");
    const lookup = page.getByRole("button", { name: "조회" });
    const row = page.getByRole("row").filter({
      has: page.getByRole("cell", { name: formattedAmount, exact: true }),
    });
    await expect(row.getByRole("cell", { name: "2038-02-01" })).toBeVisible();
    await expect(row.getByRole("cell", { name: "지출" })).toBeVisible();
    await expect(row.getByRole("cell", { name: "식비" })).toBeVisible();
    await expect(row.getByText(memo)).toBeVisible();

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
