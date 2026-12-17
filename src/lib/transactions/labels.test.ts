import { describe, expect, it } from "vitest";
import { Category } from "../../generated/prisma/enums";
import { categoriesByType, isCategoryAllowed } from "./labels";

describe("categories by transaction type", () => {
  it("offers 급여 only for income and spending categories only for expenses", () => {
    expect(categoriesByType.INCOME).toEqual(["SALARY", "OTHER"]);
    expect(categoriesByType.EXPENSE).not.toContain("SALARY");
    expect(isCategoryAllowed("EXPENSE", "SALARY")).toBe(false);
    expect(isCategoryAllowed("INCOME", "FOOD")).toBe(false);
  });

  it("gives every category at least one type", () => {
    for (const category of Object.values(Category)) {
      expect(isCategoryAllowed("INCOME", category) || isCategoryAllowed("EXPENSE", category)).toBe(true);
    }
  });
});
