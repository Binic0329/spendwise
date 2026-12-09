import { expect, test } from "@playwright/test";

test("추이 조회에 실패하면 0원 표를 표시하지 않고 기간을 다시 선택할 수 있습니다", async ({ page }) => {
  await page.goto("/transactions/trends?days=30");
  const alert = page.getByRole("region", { name: "날짜별 수입과 지출" }).getByRole("alert");
  await expect(alert).toHaveText("수입·지출 추이를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.");
  await expect(page.getByText("날짜별 금액 보기")).toHaveCount(0);
  await page.getByRole("link", { name: "최근 7일" }).click();
  await expect(page).toHaveURL(/days=7$/);
  await expect(page.getByRole("link", { name: "최근 7일" })).toHaveAttribute("aria-current", "page");
  await expect(alert).toBeVisible();
});
