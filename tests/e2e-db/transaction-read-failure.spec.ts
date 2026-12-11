import { expect } from "@playwright/test";
import pg from "pg";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";
import { test } from "./pilot-fixture";

test("거래 조회 실패를 월별 목록과 추이에서 빈 데이터로 표시하지 않습니다", async ({ page }) => {
  const db = new pg.Client({ connectionString: requireE2eDatabaseUrl(process.env.SPENDWISE_E2E_DATABASE_URL) });
  await db.connect();
  try {
    await db.query('ALTER TABLE "Transaction" RENAME TO "TransactionReadFailureFixture"');
    try {
      await page.goto("/transactions?month=2037-02");
      await expect(page.getByRole("region", { name: "월별 거래 조회" }).getByRole("alert")).toHaveText("거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.");
      await expect(page.getByRole("region", { name: "월별 요약" })).toHaveCount(0);
      await expect(page.getByRole("region", { name: "카테고리별 지출" })).toHaveCount(0);
      await expect(page.getByText("등록된 거래가 없습니다.")).toHaveCount(0);

      await page.goto("/transactions/trends?days=30");
      const alert = page.getByRole("region", { name: "날짜별 수입과 지출" }).getByRole("alert");
      await expect(alert).toHaveText("수입·지출 추이를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.");
      await expect(page.getByText("날짜별 금액 보기")).toHaveCount(0);
      await page.getByRole("link", { name: "최근 7일" }).click();
      await expect(page).toHaveURL(/days=7$/);
      await expect(page.getByRole("link", { name: "최근 7일" })).toHaveAttribute("aria-current", "page");
      await expect(alert).toBeVisible();
    } finally {
      await db.query('ALTER TABLE "TransactionReadFailureFixture" RENAME TO "Transaction"');
    }
  } finally {
    await db.end();
  }
});
