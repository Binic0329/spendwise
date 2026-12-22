import { randomInt, randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { test as base } from "./pilot-fixture";
import pg from "pg";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";

const initialDate = "2038-04-30";
const nextDate = "2038-05-01";
const currency = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });

const test = base.extend<{ transaction: { db: pg.Client; id: string; amount: number; memo: string } }>({
  transaction: async ({ ownerId }, runTest) => {
    const databaseUrl = requireE2eDatabaseUrl(process.env.SPENDWISE_E2E_DATABASE_URL);
    const db = new pg.Client({ connectionString: databaseUrl });
    const id = randomUUID();
    const amount = randomInt(1_000_000, 50_000_000);
    const memo = "수정 전 메모";
    await db.connect();
    try {
      expect((await db.query("SELECT current_database() AS name")).rows[0].name).toBe(new URL(databaseUrl).pathname.slice(1));
      await db.query(
        `INSERT INTO "Transaction" (id, type, amount, date, category, memo, "ownerId")
         VALUES ($1::uuid, 'EXPENSE', $2, $3::date, 'FOOD', $4, $5)`,
        [id, amount, initialDate, memo, ownerId],
      );
      try {
        await runTest({ db, id, amount, memo });
      } finally {
        await db.query('DELETE FROM "Transaction" WHERE id = $1::uuid', [id]);
      }
    } finally {
      await db.end();
    }
  },
});

test.use({ timezoneId: "America/Los_Angeles" });

test("기존 값을 불러오고 잘못된 수정은 거부하며 성공하면 원래 보던 달 목록으로 돌아갑니다", async ({ page, transaction }) => {
  const { db, id, amount, memo } = transaction;
  const updatedAmount = amount + 50_000_000;
  await page.goto("/transactions?month=2038-04");
  await page.getByRole("row").filter({ hasText: currency.format(amount) })
    .getByRole("link", { name: "수정" }).click();

  const form = page.getByRole("region", { name: "거래 수정 양식" });
  await expect(form.getByLabel("금액 (원)")).toHaveValue(String(amount));
  await expect(form.getByLabel("유형")).toHaveValue("EXPENSE");
  await expect(form.getByLabel("거래일")).toHaveValue(initialDate);
  await expect(form.getByLabel("카테고리")).toHaveValue("FOOD");
  await expect(form.getByLabel("메모 (선택)")).toHaveValue(memo);
  await expect(form.getByLabel("카테고리").locator("option", { hasText: "급여" })).toHaveCount(0);

  await form.getByLabel("유형").selectOption("INCOME");
  // 식비 can't be used for income, so changing the type clears it.
  await expect(form.getByLabel("카테고리")).toHaveValue("");
  await form.getByLabel("거래일").fill(nextDate);
  await form.getByLabel("카테고리").selectOption("SALARY");
  await form.getByLabel("메모 (선택)").fill("수정한 메모");
  await form.getByLabel("금액 (원)").fill("0");
  await form.getByRole("button", { name: "수정 저장" }).click();
  await expect(form.getByRole("alert")).toHaveText("입력 내용을 확인해 주세요.");
  await expect(form.getByLabel("금액 (원)")).toHaveAttribute("aria-invalid", "true");
  await expect(form.getByLabel("금액 (원)")).toHaveAccessibleDescription("금액은 1원 이상으로 입력해 주세요.");
  await expect(form.getByLabel("거래일")).toHaveValue(nextDate);
  await expect(form.getByLabel("메모 (선택)")).toHaveValue("수정한 메모");

  const load = async () => (await db.query(
    'SELECT amount, type, date::text, category, memo FROM "Transaction" WHERE id = $1::uuid',
    [id],
  )).rows;
  expect(await load()).toEqual([{ amount, type: "EXPENSE", date: initialDate, category: "FOOD", memo }]);

  await form.getByLabel("금액 (원)").fill(String(updatedAmount));
  await form.getByRole("button", { name: "수정 저장" }).click();
  // 2038 is after today, so the form asks once before saving.
  await form.getByRole("button", { name: "이 날짜로 저장" }).click();
  await expect(page).toHaveURL(/\/transactions\?month=2038-04$/);
  const notice = page.getByRole("status").filter({ hasText: "거래를 수정했습니다." });
  await expect(notice).toContainText("거래일이 바뀌어 2038-05 목록으로 옮겨졌습니다.");
  const row = page.getByRole("row").filter({ hasText: currency.format(updatedAmount) });
  await expect(row).toHaveCount(0);
  await notice.getByRole("link", { name: "2038-05 보기" }).click();
  await expect(page).toHaveURL(/\/transactions\?month=2038-05$/);
  await expect(row.getByRole("cell", { name: nextDate })).toBeVisible();
  await expect(row.getByRole("cell", { name: "수입" })).toBeVisible();
  await expect(row.getByRole("cell", { name: "급여" })).toBeVisible();
  expect(await load()).toEqual([{
    amount: updatedAmount, type: "INCOME", date: nextDate, category: "SALARY", memo: "수정한 메모",
  }]);
  await page.goto("/transactions?month=2038-04");
  await expect(page.getByRole("row").filter({ hasText: currency.format(amount) })).toHaveCount(0);
});

test("수정 화면에서 날짜를 다시 고치면 저장하지 않고 확인을 닫습니다", async ({ page, transaction }) => {
  await page.goto(`/transactions/${transaction.id}/edit?month=2038-04`);
  const form = page.getByRole("region", { name: "거래 수정 양식" });
  await form.getByRole("button", { name: "수정 저장" }).click();
  await expect(form.getByRole("alert")).toContainText("이 날짜로 저장할까요?");
  await form.getByRole("button", { name: "날짜 고치기" }).click();
  await expect(form.getByRole("alert")).toHaveCount(0);
  await expect(form.getByLabel("거래일")).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`/transactions/${transaction.id}/edit`));
});

test("없는 거래의 주소와 저장 중 사라진 거래를 안내합니다", async ({ page, transaction }) => {
  await page.goto(`/transactions/${randomUUID()}/edit`);
  await expect(page.getByRole("heading", { name: "거래를 찾을 수 없습니다" })).toBeVisible();

  await page.goto(`/transactions/${transaction.id}/edit`);
  const form = page.getByRole("region", { name: "거래 수정 양식" });
  await expect(form.getByLabel("금액 (원)")).toHaveValue(String(transaction.amount));
  await transaction.db.query('DELETE FROM "Transaction" WHERE id = $1::uuid', [transaction.id]);

  await form.getByRole("button", { name: "수정 저장" }).click();
  await form.getByRole("button", { name: "이 날짜로 저장" }).click();
  await expect(form.getByRole("alert")).toHaveText("수정할 거래를 찾을 수 없습니다.");
});

test("저장 오류 뒤에도 고른 유형과 카테고리가 남고 다시 저장하면 그대로 저장됩니다", async ({ page, transaction }) => {
  const { db, id, amount } = transaction;
  await page.goto(`/transactions/${id}/edit?month=2038-04`);
  const form = page.getByRole("region", { name: "거래 수정 양식" });
  await form.getByLabel("유형").selectOption("INCOME");
  await form.getByLabel("카테고리").selectOption("SALARY");
  await form.getByLabel("금액 (원)").fill("13,500");
  await form.getByRole("button", { name: "수정 저장" }).click();
  // 2038 is after today, but input with other problems goes straight to the server.
  await expect(form.getByRole("alert")).toHaveText("입력 내용을 확인해 주세요.");
  await expect(form.getByLabel("유형")).toHaveValue("INCOME");
  await expect(form.getByLabel("카테고리")).toHaveValue("SALARY");

  await form.getByLabel("금액 (원)").fill(String(amount));
  await form.getByRole("button", { name: "수정 저장" }).click();
  await form.getByRole("button", { name: "이 날짜로 저장" }).click();
  await expect(page).toHaveURL(/\/transactions\?month=2038-04$/);
  expect((await db.query('SELECT type, category FROM "Transaction" WHERE id = $1::uuid', [id])).rows)
    .toEqual([{ type: "INCOME", category: "SALARY" }]);
});
