import type { Category, TransactionType } from "../../generated/prisma/enums";

export const typeLabels = { INCOME: "수입", EXPENSE: "지출" } satisfies Record<TransactionType, string>;

export const categoryLabels = {
  FOOD: "식비",
  TRANSPORT: "교통",
  HOUSING: "주거",
  SHOPPING: "쇼핑",
  HEALTH: "건강",
  LEISURE: "여가",
  SALARY: "급여",
  OTHER: "기타",
} satisfies Record<Category, string>;

// Categories each type may use, in the order the pickers show them. 기타 fits both.
export const categoriesByType = {
  INCOME: ["SALARY", "OTHER"],
  EXPENSE: ["FOOD", "TRANSPORT", "HOUSING", "SHOPPING", "HEALTH", "LEISURE", "OTHER"],
} as const satisfies Record<TransactionType, readonly Category[]>;

export function isCategoryAllowed(type: TransactionType, category: Category) {
  return (categoriesByType[type] as readonly Category[]).includes(category);
}
