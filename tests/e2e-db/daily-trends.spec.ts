import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { test } from "./pilot-fixture";
import pg from "pg";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";

test.use({ hasTouch: true, viewport: { width: 390, height: 720 } });

test("실제 DB 거래를 7일·30일 구간으로 집계하고 빈 날짜를 표시합니다", async ({ page, ownerId }) => {
  const databaseUrl = requireE2eDatabaseUrl(process.env.SPENDWISE_E2E_DATABASE_URL);
  const db = new pg.Client({ connectionString: databaseUrl });
  const memo = `playwright-trends-${randomUUID()}`;
  await db.connect();
  let verifiedDatabase = false;
  try {
    const { rows: [dates] } = await db.query<{
      database: string;
      today: string;
      blank_day: string;
      first_week: string;
      first_month: string;
    }>(`
      SELECT current_database() AS database, today::text, (today - 1)::text AS blank_day,
        (today - 6)::text AS first_week, (today - 29)::text AS first_month
      FROM (SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul')::date AS today) AS dates
    `);
    expect(dates.database).toBe(new URL(databaseUrl).pathname.slice(1));
    verifiedDatabase = true;
    for (const [date, type, amount] of [
      [dates.today, "INCOME", 50000],
      [dates.today, "EXPENSE", 20000],
      [dates.first_week, "EXPENSE", 7000],
      [dates.first_month, "EXPENSE", 30000],
    ]) {
      await db.query(
        `INSERT INTO "Transaction" (id, date, type, amount, category, memo, "ownerId")
         VALUES ($1, $2, $3, $4, 'OTHER', $5, $6)`,
        [randomUUID(), date, type, amount, memo, ownerId],
      );
    }

    await page.goto("/transactions?month=2025-01");
    await page.getByRole("link", { name: "수입·지출 추이 보기" }).click();
    await expect(page.getByRole("link", { name: "최근 7일" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByTitle(`${dates.today} 수입 50,000원`)).toHaveAttribute("style", /height:\s*83\.3/);
    await expect(page.getByTitle(`${dates.today} 지출 20,000원`)).toHaveAttribute("style", /height:\s*33\.3/);

    const chart = page.getByRole("group", { name: "날짜별 수입·지출 막대그래프" });
    const firstDay = chart.getByRole("button", { name: `${dates.first_week}, 수입 0원, 지출 7,000원` });
    await firstDay.hover();
    await expect(page.getByText("지출 7,000원", { exact: true })).toBeVisible();
    await page.getByRole("heading", { name: "수입·지출 추이" }).hover();
    await expect(page.getByText("지출 20,000원", { exact: true })).toBeVisible();
    await firstDay.tap();
    await expect(firstDay).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("지출 7,000원", { exact: true })).toBeVisible();
    await firstDay.focus();
    await page.keyboard.press("ArrowRight");
    await expect(chart.getByRole("button").nth(1)).toBeFocused();
    await expect(page.getByText("지출 0원", { exact: true })).toBeVisible();

    const table = page.getByRole("table", { name: "날짜별 수입과 지출 금액" });
    const row = (date: string) => table.getByRole("row").filter({ has: page.getByRole("rowheader", { name: date }) });
    await page.getByText("날짜별 금액 보기").click();
    await expect(table.getByRole("rowheader")).toHaveCount(7);
    await expect(table.getByRole("rowheader").first()).toHaveText(dates.first_week);
    await expect(row(dates.today).getByRole("cell")).toHaveText(["50,000원", "20,000원"]);
    await expect(row(dates.blank_day).getByRole("cell")).toHaveText(["0원", "0원"]);
    await expect(row(dates.first_week).getByRole("cell")).toHaveText(["0원", "7,000원"]);
    await expect(row(dates.first_month)).toHaveCount(0);

    await page.getByRole("link", { name: "최근 30일" }).click();
    await expect(page).toHaveURL(/days=30&month=2025-01$/);
    await expect(page.getByRole("link", { name: "최근 30일" })).toHaveAttribute("aria-current", "page");
    await expect(chart.getByRole("button")).toHaveCount(30);
    await page.getByRole("link", { name: "최근 30일" }).focus();
    await page.keyboard.press("Tab");
    await expect(chart.getByRole("button").last()).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(chart.getByRole("button").nth(28)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByText("날짜별 금액 보기")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(table.getByRole("rowheader")).toHaveCount(30);
    await expect(table.getByRole("rowheader").first()).toHaveText(dates.first_month);
    await expect(row(dates.first_month).getByRole("cell")).toHaveText(["0원", "30,000원"]);
    await page.getByRole("link", { name: "최근 7일" }).click();
    await expect(page).toHaveURL(/days=7&month=2025-01$/);
    await page.getByRole("link", { name: "월별 거래 목록" }).click();
    await expect(page).toHaveURL(/\/transactions\?month=2025-01$/);
    await expect(page.locator('input[name="month"]')).toHaveValue("2025-01");

    await page.goto("/transactions/trends?month=2025-13");
    await expect(page.getByRole("link", { name: "월별 거래 목록" })).toHaveAttribute("href", "/transactions");
    await expect(page.getByRole("link", { name: "최근 30일" })).toHaveAttribute("href", "/transactions/trends?days=30");
  } finally {
    try {
      if (verifiedDatabase) await db.query('DELETE FROM "Transaction" WHERE memo = $1', [memo]);
    } finally {
      await db.end();
    }
  }
});
