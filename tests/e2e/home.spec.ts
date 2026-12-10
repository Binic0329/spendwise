import { expect, test } from "@playwright/test";

test("거래 입력이 기본 화면이며 주요 화면으로 이동할 수 있습니다", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Spendwise");

  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "거래 입력", level: 1, exact: true })).toBeVisible();
  await expect(main.getByRole("button", { name: "거래 저장" })).toBeVisible();

  const navigation = page.getByRole("navigation", { name: "주 메뉴" });
  await expect(navigation.getByRole("link", { name: "거래 입력" })).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("link", { name: "월별 내역" })).toHaveAttribute("href", "/transactions");
  await expect(navigation.getByRole("link", { name: "수입·지출 추이" })).toHaveAttribute("href", "/transactions/trends");
});
