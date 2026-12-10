import { expect, it, vi } from "vitest";
import { getMonthlyComparison } from "./monthly-comparison";
import { listMonthlyTransactions } from "./monthly";
import { getDatabaseClient } from "../db";

vi.mock("./monthly", async importOriginal => ({
  ...await importOriginal<typeof import("./monthly")>(),
  listMonthlyTransactions: vi.fn(),
}));
vi.mock("../db");

it("keeps a failed December lookup distinct from an empty previous month", async () => {
  const start = new Date("2027-01-01T00:00:00Z");
  const current = { income: BigInt(15000), expense: BigInt(0), net: BigInt(15000) };
  const db = getDatabaseClient();
  vi.mocked(listMonthlyTransactions).mockRejectedValueOnce(new Error("query failed"));
  expect(await getMonthlyComparison(db, start, current)).toEqual([
    "전월 거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.",
  ]);
  expect(listMonthlyTransactions).toHaveBeenCalledWith(db, {
    start: new Date("2026-12-01T00:00:00Z"),
    end: new Date("2026-12-31T00:00:00Z"),
  });
  vi.mocked(listMonthlyTransactions).mockResolvedValueOnce([]);
  expect(await getMonthlyComparison(db, start, current)).toEqual(["전월에 등록된 거래가 없습니다."]);
});
