import { expect, test } from "@playwright/test";

test("첫 방문과 보호 화면 직접 접근에서 로그인 화면을 표시합니다", async ({ page }) => {
  for (const path of ["/", "/transactions/new", "/transactions?month=2037-02", "/transactions/trends"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL("/login");
    await expect(page).toHaveTitle("Spendwise");
    await expect(page.getByRole("heading", { name: "로그인" })).toBeVisible();
    await expect(page.getByLabel("테스트 ID")).toBeVisible();
    await expect(page.getByLabel("비밀번호")).toHaveAttribute("type", "password");
    await expect(page.getByRole("navigation", { name: "주 메뉴" })).toHaveCount(0);
  }
});

test("세션 없이 거래 API를 호출할 수 없고 공개 가입 경로가 닫혀 있습니다", async ({ request }) => {
  expect((await request.post("/api/transactions", { data: {} })).status()).toBe(401);
  expect((await request.post("/api/auth/sign-up/email", { data: {} })).status()).toBe(404);
});
