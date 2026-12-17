import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createDatabaseClient } from "../../src/lib/db";
import { getMonthRange, listMonthlyTransactions } from "../../src/lib/transactions/monthly";
import { loadMonthlyComparison } from "../../src/lib/transactions/monthly-comparison";
import { requireTestDatabaseUrl } from "../../scripts/test-database.mjs";

const db = createDatabaseClient(requireTestDatabaseUrl(process.env.TEST_DATABASE_URL));
const ownerId = randomUUID();
beforeAll(async () => {
  await db.user.create({ data: { id: ownerId, name: "Integration test", email: `${ownerId}@spendwise.invalid` } });
});
const createdIds: string[] = [];
const sample = {
  type: "EXPENSE" as const,
  amount: 12000,
  date: new Date("2026-11-01T00:00:00.000Z"),
  category: "FOOD" as const,
};

// Each test removes only its own rows, even when an assertion fails.
afterEach(async () => {
  await db.transaction.deleteMany({ where: { id: { in: createdIds } } });
  createdIds.length = 0;
});
afterAll(async () => {
  try {
    await db.user.deleteMany({ where: { id: ownerId } });
  } finally {
    await db.$disconnect();
  }
});

function trackedId() {
  const id = randomUUID();
  createdIds.push(id);
  return id;
}

describe("PostgreSQL transaction model", () => {
  it("stores and reads an expense with its memo and exact calendar date", async () => {
    const created = await db.transaction.create({
      data: { ...sample, memo: "점심", id: trackedId() },
    });
    const found = await db.transaction.findUniqueOrThrow({ where: { id: created.id } });
    expect(found).toMatchObject({ ...sample, memo: "점심", id: created.id });
    expect(found.date.toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(found.createdAt).toBeInstanceOf(Date);
  });

  it("generates an ID and timestamp and allows an omitted memo", async () => {
    const created = await db.transaction.create({
      data: { ...sample, type: "INCOME", category: "SALARY", amount: 3000000 },
    });
    createdIds.push(created.id);
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(created.memo).toBeNull();
    expect(created.type).toBe("INCOME");
    expect(created.category).toBe("SALARY");
    expect(created.createdAt.getTime()).toBeGreaterThan(0);
    expect(await db.transaction.findUnique({ where: { id: created.id } })).toEqual(created);
  });

  it.each([1, 2147483647])("preserves integer amount boundary %i", async (amount) => {
    const created = await db.transaction.create({ data: { ...sample, amount, id: trackedId() } });
    expect((await db.transaction.findUniqueOrThrow({ where: { id: created.id } })).amount).toBe(amount);
  });

  it.each([0, -1])("rejects non-positive amount %i at the DB boundary", async (amount) => {
    const id = trackedId();
    await expect(db.$executeRaw`
      INSERT INTO "Transaction" (id, type, amount, date, category)
      VALUES (${id}::uuid, 'EXPENSE', ${amount}, DATE '2026-11-01', 'FOOD')
    `).rejects.toMatchObject({ code: "P2010" });
    expect(await db.transaction.findUnique({ where: { id } })).toBeNull();
  });

  it.each(["2026-10-31", "2026-11-01"])("preserves calendar date %s across month boundaries", async (date) => {
    const created = await db.transaction.create({
      data: { ...sample, date: new Date(`${date}T00:00:00.000Z`), id: trackedId() },
    });
    const found = await db.transaction.findUniqueOrThrow({ where: { id: created.id } });
    expect(found.date.toISOString().slice(0, 10)).toBe(date);
  });

  it("rejects an unknown category in PostgreSQL", async () => {
    const id = trackedId();
    await expect(db.$executeRaw`
      INSERT INTO "Transaction" (id, type, amount, date, category)
      VALUES (${id}::uuid, 'EXPENSE', 12000, DATE '2026-11-01', 'UNKNOWN')
    `).rejects.toMatchObject({ code: "P2010" });
    expect(await db.transaction.findUnique({ where: { id } })).toBeNull();
  });
});

it("lists only the selected month, preserving calendar dates and a stable order for ties", async () => {
  const fixtures = [
    { id: trackedId(), date: "2037-01-31", createdAt: "2037-02-03" },
    { id: trackedId(), date: "2037-02-01", createdAt: "2037-03-01" },
    { id: trackedId(), date: "2037-02-28", createdAt: "2037-03-01" },
    { id: trackedId(), date: "2037-02-28", createdAt: "2037-03-02" },
    { id: trackedId(), date: "2037-02-28", createdAt: "2037-03-02" },
    { id: trackedId(), date: "2037-03-01", createdAt: "2037-03-02" },
  ];
  await db.transaction.createMany({
    data: fixtures.map(({ id, date, createdAt }) => ({
      ...sample, ownerId, id, date: new Date(date), createdAt: new Date(createdAt),
    })),
  });

  const range = getMonthRange("2037-02");
  if (!range) throw new Error("Expected a valid month range.");
  const rows = await listMonthlyTransactions(db, range, ownerId);
  expect(rows.map(row => row.id)).toEqual([
    ...[fixtures[3].id, fixtures[4].id].sort().reverse(),
    fixtures[2].id,
    fixtures[1].id,
  ]);
  expect(rows.map(row => row.date)).toEqual(["2037-02-28", "2037-02-28", "2037-02-28", "2037-02-01"]);
  expect(rows[0]).toMatchObject({ amount: sample.amount, type: sample.type, category: sample.category });
});

it("compares both months in the same snapshot when a transaction moves across the year boundary", async () => {
  const id = trackedId();
  const january = new Date("2095-01-01");
  const december = new Date("2094-12-31");
  const range = { start: january, end: new Date("2095-01-31") };
  await db.transaction.create({
    data: { id, ownerId, date: january, type: "INCOME", category: "SALARY", amount: 10000 },
  });
  let moved = false;
  const concurrentEdit = db.$extends({
    query: {
      transaction: {
        async findMany({ args, query }) {
          const rows = await query(args);
          if (!moved && rows.some(row => row.id === id)) {
            moved = true;
            await db.transaction.update({ where: { id }, data: { date: december } });
          }
          return rows;
        },
      },
    },
  });

  // The query extension preserves the runtime contract, but Prisma types extended clients separately.
  const reader = concurrentEdit as unknown as Parameters<typeof loadMonthlyComparison>[0];
  const duringEdit = await loadMonthlyComparison(reader, range, ownerId);
  expect(duringEdit.summary?.income).toBe(BigInt(10000));
  expect(duringEdit.comparison).toEqual([{ text: "전월에 등록된 거래가 없습니다." }]);

  const afterEdit = await loadMonthlyComparison(db, range, ownerId);
  expect(afterEdit.summary?.income).toBe(BigInt(0));
  expect(afterEdit.comparison).toEqual([
    { text: "수입 10,000원 감소", direction: "DOWN", tone: "BAD" },
    { text: "지출 0원 변동 없음" },
  ]);
});
