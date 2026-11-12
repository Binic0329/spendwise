import { randomUUID } from "node:crypto";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { createDatabaseClient } from "../../src/lib/db";
import { requireTestDatabaseUrl } from "../../scripts/test-database.mjs";

const db = createDatabaseClient(requireTestDatabaseUrl(process.env.TEST_DATABASE_URL));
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
afterAll(async () => { await db.$disconnect(); });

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
