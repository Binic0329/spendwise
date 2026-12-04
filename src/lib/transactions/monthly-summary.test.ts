import { describe, expect, it } from "vitest";
import { summarizeMonthlyTransactions } from "./monthly-summary";

describe("summarizeMonthlyTransactions", () => {
  it("returns zero for an empty month", () => {
    expect(summarizeMonthlyTransactions([])).toEqual({
      income: BigInt(0), expense: BigInt(0), net: BigInt(0),
    });
  });

  it("adds income and expenses separately and keeps a negative net", () => {
    expect(summarizeMonthlyTransactions([
      { type: "INCOME", amount: 5000 },
      { type: "EXPENSE", amount: 4000 },
      { type: "INCOME", amount: 2000 },
      { type: "EXPENSE", amount: 5500 },
    ])).toEqual({ income: BigInt(7000), expense: BigInt(9500), net: BigInt(-2500) });
  });

  it("preserves totals above the maximum amount for one transaction", () => {
    expect(summarizeMonthlyTransactions([
      { type: "INCOME", amount: 2147483647 },
      { type: "INCOME", amount: 2147483647 },
      { type: "EXPENSE", amount: 1 },
    ])).toEqual({
      income: BigInt(4294967294), expense: BigInt(1), net: BigInt(4294967293),
    });
  });
});
