import { describe, expect, it } from "vitest";
import { summarizeMonthlyExpenses } from "./monthly-expenses";

describe("summarizeMonthlyExpenses", () => {
  it("groups expenses, excludes income even in the same category, and sorts by amount", () => {
    expect(summarizeMonthlyExpenses([
      { type: "EXPENSE", category: "TRANSPORT", amount: 40000 },
      { type: "EXPENSE", category: "FOOD", amount: 10000 },
      { type: "INCOME", category: "FOOD", amount: 300000 },
      { type: "EXPENSE", category: "FOOD", amount: 50000 },
      { type: "INCOME", category: "SALARY", amount: 100000 },
    ])).toEqual([
      { category: "FOOD", amount: BigInt(60000), share: 0.6 },
      { category: "TRANSPORT", amount: BigInt(40000), share: 0.4 },
    ]);
  });

  it("returns no rows for an empty or income-only month", () => {
    expect(summarizeMonthlyExpenses([])).toEqual([]);
    expect(summarizeMonthlyExpenses([
      { type: "INCOME", category: "SALARY", amount: 100 },
    ])).toEqual([]);
  });

  it("rounds shares independently and breaks equal-amount ties by category code", () => {
    expect(summarizeMonthlyExpenses([
      { type: "EXPENSE", category: "TRANSPORT", amount: 1 },
      { type: "EXPENSE", category: "OTHER", amount: 1 },
      { type: "EXPENSE", category: "FOOD", amount: 1 },
    ])).toEqual([
      { category: "FOOD", amount: BigInt(1), share: 0.333 },
      { category: "OTHER", amount: BigInt(1), share: 0.333 },
      { category: "TRANSPORT", amount: BigInt(1), share: 0.333 },
    ]);
  });

  it("rounds exact halfway values up and keeps large totals as integers", () => {
    expect(summarizeMonthlyExpenses([
      { type: "EXPENSE", category: "FOOD", amount: 247 },
      { type: "EXPENSE", category: "OTHER", amount: 1753 },
    ])).toEqual([
      { category: "OTHER", amount: BigInt(1753), share: 0.877 },
      { category: "FOOD", amount: BigInt(247), share: 0.124 },
    ]);
    expect(summarizeMonthlyExpenses([
      { type: "EXPENSE", category: "FOOD", amount: 2147483647 },
      { type: "EXPENSE", category: "FOOD", amount: 2147483647 },
    ])).toEqual([{ category: "FOOD", amount: BigInt(4294967294), share: 1 }]);
  });
});
