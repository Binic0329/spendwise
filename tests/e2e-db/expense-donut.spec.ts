import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { test } from "./pilot-fixture";
import pg from "pg";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";

test.use({ hasTouch: true });

test("월별 지출 도넛의 마우스·터치·키보드 상세 값이 표와 일치합니다", async ({ page, ownerId }) => {
  const databaseUrl = requireE2eDatabaseUrl(process.env.SPENDWISE_E2E_DATABASE_URL);
  const db = new pg.Client({ connectionString: databaseUrl });
  const fixtures = [
    { id: randomUUID(), date: "2095-06-01", type: "EXPENSE", category: "FOOD", amount: 120000 },
    { id: randomUUID(), date: "2095-06-30", type: "EXPENSE", category: "TRANSPORT", amount: 60000 },
    { id: randomUUID(), date: "2095-06-02", type: "INCOME", category: "SALARY", amount: 500000 },
    { id: randomUUID(), date: "2095-07-01", type: "EXPENSE", category: "TRANSPORT", amount: 9000 },
    { id: randomUUID(), date: "2095-08-01", type: "INCOME", category: "SALARY", amount: 500000 },
  ];

  await db.connect();
  try {
    for (const { id, date, type, category, amount } of fixtures) {
      await db.query(
        `INSERT INTO "Transaction" (id, type, amount, date, category, "ownerId")
         VALUES ($1::uuid, $2::"TransactionType", $3, $4::date, $5::"Category", $6)`,
        [id, type, amount, date, category, ownerId],
      );
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/transactions?month=2095-06");
    const expenses = page.getByRole("region", { name: "카테고리별 지출" });
    const chart = expenses.getByRole("group", { name: "카테고리별 지출 도넛 차트" });
    const details = chart.getByRole("status").locator("span");
    const table = expenses.getByRole("table");
    const activeRow = table.locator('tbody tr[aria-current="true"]').getByRole("rowheader");
    const food = chart.getByRole("button", { name: "식비" });
    const transport = chart.getByRole("button", { name: "교통" });

    await expect(table.getByRole("rowheader")).toHaveText(["식비", "교통"]);
    await expect(table.getByRole("cell")).toHaveText(["120,000원", "66.7%", "60,000원", "33.3%"]);
    await expect(details).toHaveText(["식비", "120,000원", "66.7%"]);
    await expect(activeRow).toHaveText("식비");
    await expect(chart.getByRole("button")).toHaveCount(2);
    await expect(food).toHaveAccessibleDescription("120,000원, 66.7%");
    await expect(transport).toHaveAccessibleDescription("60,000원, 33.3%");

    const ring = chart.locator("svg");
    await ring.scrollIntoViewIfNeeded();
    await ring.hover({ position: { x: 26, y: 104 } });
    await expect(activeRow).toHaveText("교통");
    await expect(details).toHaveText(["교통", "60,000원", "33.3%"]);
    await ring.tap({ position: { x: 182, y: 104 } });
    await expect(activeRow).toHaveText("식비");
    await expect(details).toHaveText(["식비", "120,000원", "66.7%"]);
    await food.focus();
    await page.keyboard.press("Tab");
    await expect(transport).toBeFocused();
    await expect(activeRow).toHaveText("교통");
    await page.keyboard.press("Space");
    await expect(transport).toHaveAttribute("aria-pressed", "true");
    await expect(details).toHaveText(["교통", "60,000원", "33.3%"]);

    await table.getByRole("cell", { name: "120,000원" }).hover();
    await expect(food).toHaveAttribute("aria-pressed", "true");
    await expect(ring.locator('path[data-category="FOOD"]')).toHaveAttribute("stroke-width", "34");
    await table.getByRole("cell", { name: "60,000원" }).tap();
    await expect(transport).toHaveAttribute("aria-pressed", "true");
    await expect(ring.locator('path[data-category="TRANSPORT"]')).toHaveAttribute("stroke-width", "34");
    await table.getByRole("button", { name: "식비" }).focus();
    await page.keyboard.press("Enter");
    await expect(activeRow).toHaveText("식비");
    await expect(food).toHaveAttribute("aria-pressed", "true");

    const selectMonth = async (month: string) => {
      await page.getByLabel("조회 월").fill(month);
      await page.getByRole("button", { name: "조회" }).click();
      await expect(page).toHaveURL(`/transactions?month=${month}`);
    };

    await selectMonth("2095-07");
    await expect(details).toHaveText(["교통", "9,000원", "100.0%"]);
    await expect(table.getByRole("cell")).toHaveText(["9,000원", "100.0%"]);
    await expect(chart.getByRole("button")).toHaveCount(1);
    await page.getByRole("link", { name: "삭제", exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(transport).toBeFocused();
    await expect(transport).toHaveAttribute("aria-pressed", "true");
    await expect(transport).toHaveAccessibleDescription("9,000원, 100.0%");
    for (const month of ["2095-08", "2095-09"]) {
      await selectMonth(month);
      await expect(expenses.getByText("이 달에는 지출이 없습니다.")).toBeVisible();
      await expect(chart).toHaveCount(0);
      await expect(table).toHaveCount(0);
    }
  } finally {
    try {
      await db.query('DELETE FROM "Transaction" WHERE id = ANY($1::uuid[])', [fixtures.map(({ id }) => id)]);
    } finally {
      await db.end();
    }
  }
});
