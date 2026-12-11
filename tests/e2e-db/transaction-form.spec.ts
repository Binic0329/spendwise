import { expect, type Page } from "@playwright/test";
import { test } from "./pilot-fixture";

const transaction = {
  amount: 12500,
  type: "EXPENSE",
  date: "2026-11-20",
  category: "FOOD",
  memo: "😀".repeat(500),
};

async function fillTransaction(page: Page) {
  await page.getByLabel("금액 (원)").fill(String(transaction.amount));
  await page.getByLabel("유형").selectOption(transaction.type);
  await page.getByLabel("거래일").fill(transaction.date);
  await page.getByLabel("카테고리").selectOption(transaction.category);
  await page.getByLabel("메모 (선택)").fill(transaction.memo);
}

async function expectRetainedSelections(page: Page) {
  await expect(page.getByLabel("유형")).toHaveValue(transaction.type);
  await expect(page.getByLabel("거래일")).toHaveValue(transaction.date);
  await expect(page.getByLabel("카테고리")).toHaveValue(transaction.category);
}

test("저장 중 중복 제출을 막고 성공하면 금액과 메모만 비웁니다", async ({ page }) => {
  const requests: unknown[] = [];
  const response = Promise.withResolvers<void>();
  await page.route("**/api/transactions", async route => {
    requests.push(route.request().postDataJSON());
    await response.promise;
    await route.fulfill({ status: 201, json: { data: transaction } });
  });

  await page.goto("/transactions/new");
  await fillTransaction(page);
  const button = page.locator('form button[type="submit"]');
  const buttonTop = () => button.evaluate(element => Math.round(
    element.getBoundingClientRect().top - element.closest("form")!.getBoundingClientRect().top -
    new DOMMatrix(getComputedStyle(element).transform).f,
  ));
  const restingTop = await buttonTop();
  await button.click();
  try {
    await expect(page.getByRole("status")).toHaveText("거래를 저장하고 있습니다.");
    await expect(page.getByRole("button", { name: "저장 중…" })).toBeDisabled();
    await expect(page.getByLabel("금액 (원)")).toBeDisabled();
    expect(await buttonTop()).toBe(restingTop);
    await page.locator("form").dispatchEvent("submit");
  } finally {
    response.resolve();
  }

  await expect(page.getByRole("status")).toHaveText("거래를 저장했습니다.");
  expect(await buttonTop()).toBe(restingTop);
  expect(requests).toEqual([transaction]);
  await expect(page.getByLabel("금액 (원)")).toHaveValue("");
  await expect(page.getByLabel("메모 (선택)")).toHaveValue("");
  await expectRetainedSelections(page);
});

test("잘못된 금액과 501 코드 포인트 메모에 항목별 오류를 표시합니다", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/transactions", async route => {
    requests += 1;
    await route.abort();
  });

  await page.goto("/transactions/new");
  await fillTransaction(page);
  await page.getByLabel("금액 (원)").fill("0");
  await page.getByLabel("메모 (선택)").fill(transaction.memo + "😀");
  await page.getByRole("button", { name: "거래 저장" }).click();

  await expect(page.getByRole("region", { name: "거래 입력" }).getByRole("alert")).toHaveText("입력 내용을 확인해 주세요.");
  await expect(page.getByLabel("금액 (원)")).toHaveAccessibleDescription("금액은 1~2,147,483,647 사이의 정수여야 합니다.");
  await expect(page.getByLabel("메모 (선택)")).toHaveAccessibleDescription(/메모는 최대 500자까지 입력할 수 있습니다/);
  await expect(page.getByLabel("메모 (선택)")).toHaveValue(transaction.memo + "😀");
  expect(requests).toBe(0);
});

test("서버 오류를 표시하고 모든 입력값을 유지합니다", async ({ page }) => {
  const message = "거래를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  await page.route("**/api/transactions", route => route.fulfill({
    status: 500,
    json: { error: { code: "INTERNAL_ERROR", message } },
  }));

  await page.goto("/transactions/new");
  await fillTransaction(page);
  await page.getByRole("button", { name: "거래 저장" }).click();

  await expect(page.getByRole("region", { name: "거래 입력" }).getByRole("alert")).toHaveText(message);
  await expect(page.getByLabel("금액 (원)")).toHaveValue(String(transaction.amount));
  await expect(page.getByLabel("메모 (선택)")).toHaveValue(transaction.memo);
  await expectRetainedSelections(page);
  await expect(page.getByRole("button", { name: "거래 저장" })).toBeEnabled();
});

test.describe("JavaScript가 꺼진 브라우저", () => {
  test.use({ javaScriptEnabled: false });

  test("브라우저 기본 제출로 거래 정보가 URL에 들어가지 않도록 폼을 비활성화합니다", async ({ page }) => {
    await page.goto("/transactions/new");

    await expect(page.locator("form")).toHaveAttribute("method", "post");
    await expect(page.getByLabel("금액 (원)")).toBeDisabled();
    await expect(page.getByLabel("메모 (선택)")).toBeDisabled();
    await expect(page.getByRole("button", { name: "거래 저장" })).toBeDisabled();
    await expect(page.getByText("거래를 저장하려면 JavaScript가 필요합니다.")).toBeVisible();
  });
});
