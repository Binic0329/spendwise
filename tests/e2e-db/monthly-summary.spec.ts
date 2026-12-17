import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { test } from "./pilot-fixture";
import pg from "pg";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";

const month = "2094-02";
const listPath = `/transactions?month=${month}`;
const addedDate = `${month}-15`;

async function expectSummary(page: Page, values: [string, string, string]) {
  const summary = page.getByRole("region", { name: "월별 요약" });
  await expect(summary.locator("dt")).toHaveText(["수입 합계", "지출 합계", "순액"]);
  await expect(summary.locator("dd")).toHaveText(values);
}

test("월 경계, 빈 달, 음수 순액과 거래 추가·수정·삭제 후 합계를 확인합니다", async ({ page, ownerId }) => {
  const databaseUrl = requireE2eDatabaseUrl(process.env.SPENDWISE_E2E_DATABASE_URL);
  const db = new pg.Client({ connectionString: databaseUrl });
  const memo = `playwright-summary-${randomUUID()}`;
  const fixtures = [
    { id: randomUUID(), date: "2093-12-31", type: "INCOME", amount: 990000 },
    { id: randomUUID(), date: "2094-01-31", type: "INCOME", amount: 990000 },
    { id: randomUUID(), date: "2094-02-01", type: "INCOME", amount: 70000 },
    { id: randomUUID(), date: "2094-02-28", type: "EXPENSE", amount: 80000 },
    { id: randomUUID(), date: "2094-03-01", type: "EXPENSE", amount: 880000 },
  ];

  await db.connect();
  try {
    expect((await db.query("SELECT current_database() AS name")).rows[0].name).toBe(new URL(databaseUrl).pathname.slice(1));
    try {
      for (const { id, date, type, amount } of fixtures) {
        await db.query(
          `INSERT INTO "Transaction" (id, type, amount, date, category, "ownerId")
           VALUES ($1::uuid, $2::"TransactionType", $3, $4::date, 'OTHER', $5)`,
          [id, type, amount, date, ownerId],
        );
      }

      await page.goto("/transactions?month=2094-04");
      await expectSummary(page, ["0원", "0원", "0원"]);
      await expect(page.getByText("2094-04에 등록된 거래가 없습니다.")).toBeVisible();
      const expenses = page.getByRole("region", { name: "카테고리별 지출" });
      const expenseTable = expenses.getByRole("table", { name: "카테고리별 지출" });
      await expect(expenses.getByText("이 달에는 지출이 없습니다.")).toBeVisible();
      await expect(expenseTable).toHaveCount(0);

      await page.goto("/transactions?month=2093-12");
      await expect(page.getByText("전월에 등록된 거래가 없습니다.")).toBeVisible();

      await page.goto("/transactions?month=2094-01");
      await expect(page.getByText("수입 0원 변동 없음")).toBeVisible();
      await expect(page.getByText("지출 0원 변동 없음")).toBeVisible();
      await expectSummary(page, ["990,000원", "0원", "990,000원"]);
      await expect(expenses.getByText("이 달에는 지출이 없습니다.")).toBeVisible();
      await expect(expenseTable).toHaveCount(0);

      await page.getByLabel("조회 월").fill(month);
      await page.getByRole("button", { name: "조회" }).click();
      await expect(page).toHaveURL(listPath);
      // The arrow shows the direction only. Red means the change is bad for the user.
      const incomeChange = page.locator("p").filter({ hasText: "수입 920,000원 감소" });
      const expenseChange = page.locator("p").filter({ hasText: "지출 80,000원 증가" });
      await expect(incomeChange).toHaveClass(/text-danger/);
      await expect(incomeChange.locator("[data-direction]")).toHaveText("\u00a0↓");
      await expect(expenseChange).toHaveClass(/text-danger/);
      await expect(expenseChange.locator("[data-direction]")).toHaveText("\u00a0↑");
      await expectSummary(page, ["70,000원", "80,000원", "-10,000원"]);
      await expect(expenseTable.getByRole("rowheader")).toHaveText(["기타"]);
      await expect(expenseTable.getByRole("cell")).toHaveText(["80,000원", "100.0%"]);

      await page.getByRole("navigation", { name: "주 메뉴" }).getByRole("link", { name: "거래 입력", exact: true }).click();
      await page.getByLabel("금액 (원)").fill("5000");
      await page.getByRole("radio", { name: "지출" }).check();
      await page.getByLabel("거래일").fill(addedDate);
      await page.getByRole("combobox", { name: "카테고리" }).click();
      await page.getByRole("option", { name: "식비", exact: true }).click();
      await page.getByLabel("메모 (선택)").fill(memo);
      await page.getByRole("button", { name: "거래 저장" }).click();
      // 2094 is after today, so the form asks once, then opens the saved month.
      await page.getByRole("button", { name: "이 날짜로 저장" }).click();
      await expect(page).toHaveURL(listPath);
      await expect(page.getByText("거래를 저장했습니다.")).toBeVisible();
      await expectSummary(page, ["70,000원", "85,000원", "-15,000원"]);
      await expect(expenseTable.getByRole("rowheader")).toHaveText(["기타", "식비"]);
      await expect(expenseTable.getByRole("cell")).toHaveText(["80,000원", "94.1%", "5,000원", "5.9%"]);

      const row = page.getByRole("row").filter({ has: page.locator(`time[datetime="${addedDate}"]`) });
      await row.getByRole("link", { name: "수정" }).click();
      await page.getByLabel("금액 (원)").fill("20000");
      await page.getByLabel("유형").selectOption("INCOME");
      await page.getByLabel("카테고리").selectOption("OTHER");
      await page.getByRole("button", { name: "수정 저장" }).click();
      await page.getByRole("button", { name: "이 날짜로 저장" }).click();
      await expect(page).toHaveURL(listPath);
      await expectSummary(page, ["90,000원", "80,000원", "10,000원"]);
      await expect(expenseTable.getByRole("rowheader")).toHaveText(["기타"]);
      await expect(expenseTable.getByRole("cell")).toHaveText(["80,000원", "100.0%"]);

      await row.getByRole("link", { name: "삭제", exact: true }).click();
      await page.getByRole("button", { name: "거래 삭제" }).click();
      await expect(page).toHaveURL(listPath);
      await expectSummary(page, ["70,000원", "80,000원", "-10,000원"]);
    } finally {
      await db.query('DELETE FROM "Transaction" WHERE id = ANY($1::uuid[]) OR memo = $2', [
        fixtures.map(({ id }) => id), memo,
      ]);
    }
  } finally {
    await db.end();
  }
});
