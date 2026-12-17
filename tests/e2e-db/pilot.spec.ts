import { randomBytes, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import pg from "pg";
import { provisionPilotAccounts } from "../../scripts/pilot-accounts.mjs";
import { requireE2eDatabaseUrl } from "../../scripts/test-database.mjs";

async function logIn(page: Page, { username, password }: { username: string; password: string }) {
  await page.getByLabel("테스트 ID").fill(username);
  await page.getByLabel("비밀번호").fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(page.getByRole("heading", { name: "가계부 홈" })).toBeVisible();
}

for (const profile of [
  { name: "데스크톱", viewport: { width: 1280, height: 900 }, hasTouch: false },
  { name: "모바일", viewport: { width: 390, height: 720 }, hasTouch: true },
]) {
  test(`${profile.name}에서 동일한 샘플로 시작하고 작업과 집계를 계정별로 분리합니다`, async ({ browser, baseURL }) => {
    const db = new pg.Client({ connectionString: requireE2eDatabaseUrl(process.env.SPENDWISE_E2E_DATABASE_URL) });
    const accounts = Array.from({ length: 4 }, () => ({
      username: `pilot-${randomBytes(5).toString("hex")}`,
      password: randomBytes(18).toString("hex"),
    }));
    accounts.unshift({ username: "pilot-operator", password: randomBytes(18).toString("hex") });
    const options = { baseURL, viewport: profile.viewport, hasTouch: profile.hasTouch };
    const contexts = await Promise.all([browser.newContext(options), browser.newContext(options)]);
    const [first, second] = await Promise.all(contexts.map(context => context.newPage()));
    const legacyId = randomUUID();
    await db.connect();

    try {
      await db.query('DELETE FROM "RateLimit"');
      expect(await provisionPilotAccounts(db, accounts)).toBe(5);
      const seed = await db.query(`
        SELECT u.username, count(t.id)::int AS count, sum(t.amount)::int AS amount
        FROM "User" u JOIN "Transaction" t ON t."ownerId" = u.id
        WHERE u.username = ANY($1) GROUP BY u.username
      `, [accounts.map(account => account.username)]);
      expect(seed.rows.map(row => [row.count, row.amount])).toEqual(Array.from({ length: 5 }, () => [6, 460000]));

      await first.goto("/");
      await first.getByLabel("테스트 ID").fill(accounts[0].username);
      await first.getByLabel("비밀번호").fill(randomBytes(18).toString("hex"));
      await first.getByRole("button", { name: "로그인", exact: true }).click();
      await expect(first.getByRole("region", { name: "테스트 계정 로그인" }).getByRole("alert")).toHaveText("테스트 ID와 비밀번호를 확인해 주세요.");
      await logIn(first, accounts[0]);
      await second.goto("/");
      await logIn(second, accounts[1]);

      const details = second.getByRole("link").filter({ has: second.getByRole("heading", { name: "이번 달 요약" }) });
      const trends = second.getByRole("link").filter({ has: second.getByRole("heading", { name: "최근 7일 수입·지출" }) });
      const baseline = await details.innerText();
      const trendBaseline = await trends.innerText();
      expect(await second.locator("body").evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(profile.viewport.width);
      await trends.click();
      await expect(second.getByRole("heading", { name: "수입·지출 추이", exact: true })).toBeVisible();
      await expect(second.getByRole("link", { name: "최근 7일" })).toHaveAttribute("aria-current", "page");
      await second.goto("/");
      await expect(first.getByRole("link").filter({ has: first.getByRole("heading", { name: "이번 달 요약" }) })).toHaveText(baseline, { useInnerText: true });
      const month = (await details.getAttribute("href"))!.split("month=")[1];
      const today = (await db.query(`SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul')::date::text AS date`)).rows[0].date;

      await db.query(`
        INSERT INTO "Transaction" (id, type, amount, date, category)
        VALUES ($1, 'EXPENSE', 999999, $2, 'OTHER')
      `, [legacyId, today]);
      await first.getByRole("link", { name: "거래 등록" }).click();
      await first.getByLabel("금액 (원)").fill("67890");
      await first.getByRole("radio", { name: "지출" }).check();
      await first.getByLabel("거래일").fill(today);
      await first.getByRole("combobox", { name: "카테고리" }).click();
      await first.getByRole("option", { name: "식비", exact: true }).click();
      await first.getByRole("button", { name: "거래 저장" }).click();
      await expect(first).toHaveURL(`/transactions?month=${today.slice(0, 7)}`);
      await expect(first.getByText("거래를 저장했습니다.")).toBeVisible();
      const row = first.getByRole("row").filter({ hasText: "67,890" });
      await expect(row).toBeVisible();
      await expect(first.getByText("999,999", { exact: false })).toHaveCount(0);
      const editHref = (await row.getByRole("link", { name: "수정" }).getAttribute("href"))!;
      const deleteHref = (await row.getByRole("link", { name: "삭제" }).getAttribute("href"))!;

      await second.reload();
      await expect(details).toHaveText(baseline, { useInnerText: true });
      await expect(trends).toHaveText(trendBaseline, { useInnerText: true });
      await second.getByRole("link").filter({ has: second.getByRole("heading", { name: "주요 지출 카테고리" }) }).click();
      await expect(second).toHaveURL(new RegExp(`month=${month}#monthly-expenses$`));
      await expect(second.locator("#monthly-expenses")).toBeVisible();
      await expect(second.getByRole("row").filter({ hasText: "67,890" })).toHaveCount(0);
      await second.goto(editHref);
      await expect(second.getByRole("heading", { name: "거래를 찾을 수 없습니다" })).toBeVisible();
      await second.goto(deleteHref);
      await expect(second.getByRole("region", { name: "거래 삭제 확인 양식" }).getByRole("alert")).toHaveText("삭제할 거래를 찾을 수 없습니다.");

      await first.goto(editHref);
      await first.getByLabel("금액 (원)").fill("67900");
      await first.getByRole("button", { name: "수정 저장" }).click();
      await expect(first.getByRole("row").filter({ hasText: "67,900" })).toBeVisible();
      expect(await provisionPilotAccounts(db, accounts)).toBe(0);
      await first.reload();
      await expect(first.getByRole("row").filter({ hasText: "67,900" })).toBeVisible();
      await first.getByRole("row").filter({ hasText: "67,900" }).getByRole("link", { name: "삭제" }).click();
      await first.getByRole("button", { name: "거래 삭제", exact: true }).click();
      await expect(first.getByText("거래를 삭제했습니다.", { exact: true })).toBeVisible();

      await first.getByRole("button", { name: "로그아웃" }).click();
      await expect(first).toHaveURL("/login");
      const activeSessions = await db.query(`
        SELECT id FROM "Session" WHERE "userId" = (SELECT id FROM "User" WHERE username = $1)
      `, [accounts[0].username]);
      expect(activeSessions.rowCount).toBe(0);
      await first.goto(editHref);
      await expect(first).toHaveURL("/login");
      await db.query(`
        UPDATE "Session" SET "expiresAt" = NOW() - INTERVAL '1 minute'
        WHERE "userId" = (SELECT id FROM "User" WHERE username = $1)
      `, [accounts[1].username]);
      await second.goto("/transactions/trends");
      await expect(second).toHaveURL("/login");
    } finally {
      await Promise.all(contexts.map(context => context.close()));
      await db.query('DELETE FROM "Transaction" WHERE id = $1 OR "ownerId" IN (SELECT id FROM "User" WHERE username = ANY($2))', [legacyId, accounts.map(account => account.username)]);
      await db.query('DELETE FROM "User" WHERE username = ANY($1)', [accounts.map(account => account.username)]);
      await db.end();
    }
  });
}
