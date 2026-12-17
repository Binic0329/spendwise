import { expect } from "@playwright/test";
import { test } from "./pilot-fixture";

test("거래 입력 화면에서 월별 목록을 열고 조회할 월을 주소에 반영합니다", async ({ page }) => {
  await page.goto("/transactions/new");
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
  await expect(page.getByRole("alert").filter({ hasText: "조회할 월을 다시 선택해 주세요." })).toBeVisible();
  await expect(page.getByLabel("조회 월")).toHaveValue(/^\d{4}-\d{2}$/);
});
