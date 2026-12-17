import { randomInt, randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { test as base } from "./pilot-fixture";
import pg from "pg";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";

const date = "2038-06-30";
const listPath = "/transactions?month=2038-06";
const memo = "팀 회식비 정산\n영수증은 메일함에 있음";
const currency = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });

const test = base.extend<{ transaction: { db: pg.Client; id: string; amount: number } }>({
  transaction: async ({ ownerId }, runTest) => {
    const databaseUrl = requireE2eDatabaseUrl(process.env.SPENDWISE_E2E_DATABASE_URL);
    const db = new pg.Client({ connectionString: databaseUrl });
    const id = randomUUID();
    const amount = randomInt(100_000_000, 200_000_000);
    await db.connect();
    try {
      expect((await db.query("SELECT current_database() AS name")).rows[0].name).toBe(new URL(databaseUrl).pathname.slice(1));
      await db.query(
        `INSERT INTO "Transaction" (id, type, amount, date, category, memo, "ownerId")
         VALUES ($1::uuid, 'EXPENSE', $2, $3::date, 'FOOD', $4, $5)`,
        [id, amount, date, memo, ownerId],
      );
      try {
        await runTest({ db, id, amount });
      } finally {
        await db.query('DELETE FROM "Transaction" WHERE id = $1::uuid', [id]);
      }
    } finally {
      await db.end();
    }
  },
});

test("취소하면 거래가 남고 확인하면 거래가 DB와 월별 목록에서 사라집니다", async ({ page, transaction }) => {
  const { db, id, amount } = transaction;
  const count = async () => (await db.query('SELECT id FROM "Transaction" WHERE id = $1::uuid', [id])).rowCount;
  const row = page.getByRole("row").filter({ hasText: currency.format(amount) });
  const open = () => row.getByRole("link", { name: "삭제", exact: true }).click();
  await page.goto(listPath);
  await open();
  await expect(page.getByRole("heading", { name: "거래 삭제 확인" })).toBeVisible();
  const confirmation = page.getByRole("region", { name: "거래 삭제 확인 양식" });
  await expect(confirmation).toContainText(currency.format(amount));
  await expect(confirmation).toContainText(date);
  await expect(confirmation.locator("dd").last()).toHaveText(memo);
  expect(await count()).toBe(1);

  await confirmation.getByRole("link", { name: "취소" }).click();
  await expect(page).toHaveURL(/\/transactions\?month=2038-06$/);
  await expect(page.getByText("거래를 삭제했습니다.", { exact: true })).toHaveCount(0);
  await expect(row).toBeVisible();
  expect(await count()).toBe(1);

  await open();
  await confirmation.getByRole("button", { name: "거래 삭제" }).click();
  await expect(page).toHaveURL(/\/transactions\?month=2038-06$/);
  const success = page.getByRole("status").filter({ hasText: "거래를 삭제했습니다." });
  await expect(success).toBeVisible();
  // The notice closes by itself and doesn't come back after a reload.
  await expect(success).toHaveCount(0, { timeout: 10_000 });
  await page.reload();
  await expect(success).toHaveCount(0);
  await expect(row).toHaveCount(0);
  expect(await count()).toBe(0);
});

test("존재하지 않는 거래 주소와 확인 화면을 연 뒤 사라진 거래를 안내합니다", async ({ page, transaction }) => {
  const confirmation = page.getByRole("region", { name: "거래 삭제 확인 양식" });
  await page.goto(`/transactions/${randomUUID()}/delete?month=2038-06`);
  await expect(confirmation.getByRole("alert")).toHaveText("삭제할 거래를 찾을 수 없습니다.");
  await expect(confirmation.getByRole("button", { name: "거래 삭제" })).toHaveCount(0);

  await page.goto(`/transactions/${transaction.id}/delete?month=2038-06`);
  const confirm = confirmation.getByRole("button", { name: "거래 삭제" });
  await expect(confirm).toBeVisible();
  await transaction.db.query('DELETE FROM "Transaction" WHERE id = $1::uuid', [transaction.id]);

  await confirm.click();
  await expect(confirmation.getByRole("alert")).toHaveText("삭제할 거래를 찾을 수 없습니다.");
  await expect(confirmation.getByRole("link", { name: "취소" })).toHaveAttribute("href", listPath);
});

test("목록에 메모 요약을 보여 주고 행을 누르면 상세 화면을 엽니다", async ({ page, transaction }) => {
  const row = page.getByRole("row").filter({ hasText: currency.format(transaction.amount) });
  await page.goto(listPath);
  await expect(row.locator(".ledger-memo")).toContainText("팀 회식비 정산");

  // The whole row opens the detail view, not only the category name.
  const box = (await row.boundingBox())!;
  await page.mouse.click(box.x + 12, box.y + box.height / 2);
  await expect(page).toHaveURL(new RegExp(`/transactions/${transaction.id}\\?month=2038-06$`));
  await expect(page.getByRole("heading", { name: "거래 상세" })).toBeVisible();
  const detail = page.getByRole("region", { name: "거래 상세 내용" });
  await expect(detail).toContainText(date);
  await expect(detail).toContainText(currency.format(transaction.amount));
  await expect(detail.locator("dd").last()).toHaveText(memo);
  await expect(detail.getByRole("link", { name: "수정" })).toHaveAttribute("href", `/transactions/${transaction.id}/edit?month=2038-06`);
  await expect(detail.getByRole("link", { name: "삭제" })).toHaveAttribute("href", `/transactions/${transaction.id}/delete?month=2038-06`);

  await page.getByRole("link", { name: "월별 거래 목록으로 돌아가기" }).click();
  await expect(page).toHaveURL(/\/transactions\?month=2038-06$/);
  // The row buttons still open their own screens.
  await row.getByRole("link", { name: "삭제", exact: true }).click();
  await expect(page.getByRole("heading", { name: "거래 삭제 확인" })).toBeVisible();
});
