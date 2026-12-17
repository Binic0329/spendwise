import { expect, it, vi } from "vitest";
import { loadMonthlyComparison } from "./monthly-comparison";
import { getMonthRange, listMonthlyTransactions } from "./monthly";

vi.mock("./monthly", async importOriginal => ({
  ...await importOriginal<typeof import("./monthly")>(),
  listMonthlyTransactions: vi.fn(),
}));

it("keeps a failed December lookup distinct from an empty previous month", async () => {
  const range = { start: new Date("2027-01-01"), end: new Date("2027-01-31") };
  const tx = {} as Parameters<typeof listMonthlyTransactions>[0];
  const db: Parameters<typeof loadMonthlyComparison>[0] = { $transaction: async callback => callback(tx) };
  const rows = [{ id: "january", type: "INCOME", amount: 15000, date: "2027-01-01", category: "SALARY", memo: null }] as const;
  vi.mocked(listMonthlyTransactions).mockResolvedValueOnce([...rows]).mockRejectedValueOnce(new Error("query failed"));
  const failed = await loadMonthlyComparison(db, range, "test-owner");
  expect(failed).toEqual({
    transactions: rows,
    summary: { income: BigInt(15000), expense: BigInt(0), net: BigInt(15000) },
    comparison: [{ text: "전월 거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요." }],
  });
  expect(listMonthlyTransactions).toHaveBeenLastCalledWith(tx, {
    start: new Date("2026-12-01"),
    end: new Date("2026-12-31"),
  }, "test-owner");
  vi.mocked(listMonthlyTransactions).mockResolvedValueOnce([...rows]).mockResolvedValueOnce([]);
  expect((await loadMonthlyComparison(db, range, "test-owner")).comparison).toEqual([{ text: "전월에 등록된 거래가 없습니다." }]);
});

it("rounds increases against the previous total and omits a percent for a zero baseline", async () => {
  const range = getMonthRange("2026-12")!;
  const db: Parameters<typeof loadMonthlyComparison>[0] = {
    $transaction: async callback => callback({} as Parameters<typeof listMonthlyTransactions>[0]),
  };
  const previousIncome = { id: "november", type: "INCOME", amount: 193500, date: "2026-11-01", category: "SALARY", memo: null } as const;
  vi.mocked(listMonthlyTransactions).mockResolvedValueOnce([
    { ...previousIncome, id: "december", date: "2026-12-01", amount: 200000 },
    { id: "expense", type: "EXPENSE", amount: 12000, date: "2026-12-01", category: "FOOD", memo: null },
  ]).mockResolvedValueOnce([previousIncome]);

  expect((await loadMonthlyComparison(db, range, "test-owner")).comparison).toEqual([
    { text: "수입 6,500원 증가", direction: "UP", tone: "GOOD", increasePercent: "3.4%" },
    { text: "지출 12,000원 증가", direction: "UP", tone: "BAD" },
  ]);
});

it("points the arrow by direction and marks only the good or bad news by tone", async () => {
  const range = getMonthRange("2026-12")!;
  const db: Parameters<typeof loadMonthlyComparison>[0] = {
    $transaction: async callback => callback({} as Parameters<typeof listMonthlyTransactions>[0]),
  };
  const row = (id: string, type: "INCOME" | "EXPENSE", amount: number, date: string) =>
    ({ id, type, amount, date, category: type === "INCOME" ? "SALARY" : "FOOD", memo: null }) as const;
  vi.mocked(listMonthlyTransactions).mockResolvedValueOnce([
    row("income-now", "INCOME", 100000, "2026-12-01"),
    row("expense-now", "EXPENSE", 30000, "2026-12-02"),
  ]).mockResolvedValueOnce([
    row("income-before", "INCOME", 150000, "2026-11-01"),
    row("expense-before", "EXPENSE", 50000, "2026-11-02"),
  ]);
  expect((await loadMonthlyComparison(db, range, "test-owner")).comparison).toEqual([
    { text: "수입 50,000원 감소", direction: "DOWN", tone: "BAD" },
    { text: "지출 20,000원 감소", direction: "DOWN", tone: "GOOD" },
  ]);

  vi.mocked(listMonthlyTransactions).mockResolvedValueOnce([row("same", "INCOME", 1000, "2026-12-01")])
    .mockResolvedValueOnce([row("same-before", "INCOME", 1000, "2026-11-01")]);
  expect((await loadMonthlyComparison(db, range, "test-owner")).comparison).toEqual([
    { text: "수입 0원 변동 없음" },
    { text: "지출 0원 변동 없음" },
  ]);
});
