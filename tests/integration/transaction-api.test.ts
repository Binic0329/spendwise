import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { POST } from "../../src/app/api/transactions/route";
import { hashPassword } from "better-auth/crypto";
import { getAuth } from "../../src/lib/auth";
import { getDatabaseClient } from "../../src/lib/db";
import { createTransactionHandler } from "../../src/lib/transactions/handler";
import { requireTestDatabaseUrl } from "../../scripts/test-database.mjs";
requireTestDatabaseUrl(process.env.DATABASE_URL);
const db = getDatabaseClient();
const memo = `story22-test-${randomUUID()}`;
const input = { type: "EXPENSE", amount: 12000, date: "2026-11-01", category: "FOOD", memo };
const username = `test-${randomUUID().slice(0, 12)}`;
const ownerId = randomUUID();
let cookie = "";
const request = (value: unknown, authCookie = cookie) => new Request("http://localhost/api/transactions", { method: "POST", headers: { "Content-Type": "application/json", cookie: authCookie }, body: JSON.stringify(value) });
beforeAll(async () => {
  const password = randomBytes(18).toString("hex");
  await db.user.create({
    data: {
      id: ownerId,
      email: `${username}@spendwise.invalid`,
      name: username,
      username,
      accounts: { create: { id: randomUUID(), accountId: ownerId, providerId: "credential", password: await hashPassword(password) } },
    },
  });
  const response = await getAuth()!.api.signInUsername({ body: { username, password }, asResponse: true });
  expect(response.ok).toBe(true);
  cookie = response.headers.getSetCookie()[0].split(";")[0];
});
afterEach(async () => { await db.transaction.deleteMany({ where: { memo } }); });
afterAll(async () => {
  try {
    await db.user.deleteMany({ where: { id: ownerId } });
  } finally {
    await db.$disconnect();
  }
});
describe("real route and PostgreSQL", () => {
  it("rejects anonymous requests without creating a transaction", async () => {
    const response = await POST(request(input, ""));
    expect(response.status).toBe(401);
    expect(await db.transaction.count({ where: { memo } })).toBe(0);
  });
  it.each([["EXPENSE", "FOOD"], ["INCOME", "SALARY"]])("persists valid %s through the actual route", async (type, category) => {
    const response = await POST(request({ ...input, type, category }));
    expect(response.status).toBe(201);
    const { data } = await response.json();
    expect(data).toMatchObject({ ...input, type, category });
    const saved = await db.transaction.findUniqueOrThrow({ where: { id: data.id } });
    expect(saved).toMatchObject({ ...input, ownerId, type, category, date: new Date("2026-11-01T00:00:00.000Z") });
  });
  it.each([{ amount: 0 }, { amount: "12000" }, { date: "2026-02-29" }, { category: "UNKNOWN" }, { category: "SALARY" }, { type: "INCOME", category: "FOOD" }, { type: "OTHER" }, { memo: "가".repeat(501) }, { id: randomUUID() }])("invalid input creates no row (%#)", async patch => {
    const before = await db.transaction.count();
    const response = await POST(request({ ...input, ...patch }));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(await db.transaction.count()).toBe(before);
  });
  it("hides a real DB constraint failure and leaves no row", async () => {
    const before = await db.transaction.count();
    const handler = createTransactionHandler(data => db.transaction.create({ data: { ...data, amount: 0 } }));
    const response = await handler(request(input));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: { code: "INTERNAL_ERROR", message: "거래를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요." } });
    expect(await db.transaction.count()).toBe(before);
  });
});
