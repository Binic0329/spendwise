import { describe, expect, it } from "vitest";
import { applyFieldChange, categoryOptionsFor, isFutureDate, type TransactionFormValues } from "./transaction-form-rules";

const values: TransactionFormValues = { amount: "1000", type: "EXPENSE", date: "2026-12-17", category: "FOOD", memo: "" };

describe("categoryOptionsFor", () => {
  it("offers only the categories that fit the type", () => {
    expect(categoryOptionsFor("INCOME")).toEqual(["SALARY", "OTHER"]);
    expect(categoryOptionsFor("EXPENSE")).not.toContain("SALARY");
  });

  it("keeps a saved category that no longer fits, so an older transaction still shows it", () => {
    expect(categoryOptionsFor("EXPENSE", "SALARY")).toContain("SALARY");
    expect(categoryOptionsFor("EXPENSE", "FOOD")).toEqual(categoryOptionsFor("EXPENSE"));
  });

  it("offers every category before a type is chosen", () => {
    expect(categoryOptionsFor("")).toHaveLength(8);
  });
});

describe("applyFieldChange", () => {
  it("clears a category that the new type can't use", () => {
    expect(applyFieldChange(values, "type", "INCOME")).toMatchObject({ type: "INCOME", category: "" });
  });

  it("keeps a category that both types can use", () => {
    expect(applyFieldChange({ ...values, category: "OTHER" }, "type", "INCOME").category).toBe("OTHER");
  });

  it("changes only the given field otherwise", () => {
    expect(applyFieldChange(values, "memo", "점심")).toEqual({ ...values, memo: "점심" });
  });
});

describe("isFutureDate", () => {
  it("is true only for a complete date after today", () => {
    expect(isFutureDate("2026-12-18", "2026-12-17")).toBe(true);
    expect(isFutureDate("2026-12-17", "2026-12-17")).toBe(false);
    expect(isFutureDate("2026-12-01", "2026-12-17")).toBe(false);
    expect(isFutureDate("", "2026-12-17")).toBe(false);
    expect(isFutureDate("202612-01", "2026-12-17")).toBe(false);
  });
});
