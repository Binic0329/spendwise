import { expect, test } from "@playwright/test";

test("기본 페이지의 제목과 주요 콘텐츠가 표시됩니다", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Spendwise");

  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { name: "Spendwise", level: 1, exact: true }),
  ).toBeVisible();
  await expect(
    main.getByText("개인 재무 분석 프로젝트", { exact: true }),
  ).toBeVisible();
  await expect(main.getByRole("heading", { name: "거래 입력", level: 2 })).toBeVisible();
});
