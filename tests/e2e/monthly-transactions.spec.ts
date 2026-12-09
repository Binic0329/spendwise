import { expect, test } from "@playwright/test";

test("거래 입력 화면에서 월별 목록을 열고 조회할 월을 주소에 반영합니다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "월별 거래 목록 보기" }).click();
  await expect(page.getByRole("heading", { name: "월별 거래 목록" })).toBeVisible();

  const month = page.getByLabel("조회 월");
  await month.fill("2037-02");
  await page.getByRole("button", { name: "조회" }).click();
  await expect(page).toHaveURL(/\/transactions\?month=2037-02$/);
  await expect(month).toHaveValue("2037-02");

  await month.fill("2037-03");
  await page.getByRole("button", { name: "조회" }).click();
  await expect(page).toHaveURL(/\/transactions\?month=2037-03$/);
  await page.goBack();
  await expect(month).toHaveValue("2037-02");
});

test("잘못된 조회 월의 안내와 다시 조회할 입력란을 표시합니다", async ({ page }) => {
  await page.goto("/transactions?month=2037-13");
  await expect(page.getByRole("alert").filter({ hasText: "YYYY-MM" })).toBeVisible();
  await expect(page.getByLabel("조회 월")).toHaveValue(/^\d{4}-\d{2}$/);
});

test("DB 조회에 실패하면 빈 달이나 0원 요약으로 표시하지 않습니다", async ({ page }) => {
  await page.goto("/transactions?month=2037-02");

  const section = page.getByRole("region", { name: "월별 거래 조회" });
  await expect(section.getByRole("alert")).toHaveText("거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.");
  await expect(section.getByRole("region", { name: "월별 요약" })).toHaveCount(0);
  await expect(section.getByRole("region", { name: "카테고리별 지출" })).toHaveCount(0);
  await expect(section.getByText("등록된 거래가 없습니다.")).toHaveCount(0);
});
