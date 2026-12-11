import { expect, it, vi } from "vitest";
import { loadMonthlyComparison } from "./monthly-comparison";
import { listMonthlyTransactions } from "./monthly";

vi.mock("./monthly", async importOriginal => ({
  ...await importOriginal<typeof import("./monthly")>(),
  listMonthlyTransactions: vi.fn(),
}));

it("keeps a failed December lookup distinct from an empty previous month", async () => {
  const range = { start: new Date("2027-01-01"), end: new Date("2027-01-31") };
  const tx = {} as Parameters<typeof listMonthlyTransactions>[0];
  const db: Parameters<typeof loadMonthlyComparison>[0] = { $transaction: async callback => callback(tx) };
  const rows = [{ id: "january", type: "INCOME", amount: 15000, date: "2027-01-01", category: "SALARY" }] as const;
  vi.mocked(listMonthlyTransactions).mockResolvedValueOnce([...rows]).mockRejectedValueOnce(new Error("query failed"));
  const failed = await loadMonthlyComparison(db, range, "test-owner");
  expect(failed).toEqual({
    transactions: rows,
    summary: { income: BigInt(15000), expense: BigInt(0), net: BigInt(15000) },
    comparison: ["전월 거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요."],
  });
  expect(listMonthlyTransactions).toHaveBeenLastCalledWith(tx, {
    start: new Date("2026-12-01"),
    end: new Date("2026-12-31"),
  }, "test-owner");
  vi.mocked(listMonthlyTransactions).mockResolvedValueOnce([...rows]).mockResolvedValueOnce([]);
  expect((await loadMonthlyComparison(db, range, "test-owner")).comparison).toEqual(["전월에 등록된 거래가 없습니다."]);
});
