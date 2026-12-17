import { Category, TransactionType } from "../generated/prisma/enums";
import { categoriesByType } from "../lib/transactions/labels";

// Rules shared by the entry and edit forms. Kept free of React so they can be unit tested.

export type TransactionFormValues = Record<"amount" | "type" | "date" | "category" | "memo", string>;
export type TransactionField = keyof TransactionFormValues;

const categories = Object.values(Category);

/** The latest date the date input accepts, so a year can't be typed with more than four digits. */
export const MAX_DATE_INPUT = "9999-12-31";

function isTransactionType(value: string): value is TransactionType {
  return (Object.values(TransactionType) as string[]).includes(value);
}

function isCategory(value: string): value is Category {
  return (categories as string[]).includes(value);
}

/**
 * Categories to offer for the chosen type. A saved category that no longer fits stays listed,
 * so an older transaction still shows what it holds until the user picks another.
 */
export function categoryOptionsFor(type: string, current = ""): Category[] {
  if (!isTransactionType(type)) return categories;
  const options: Category[] = [...categoriesByType[type]];
  if (isCategory(current) && !options.includes(current)) options.push(current);
  return options;
}

/** Applies one field change. Changing the type clears a category that the new type can't use. */
export function applyFieldChange(values: TransactionFormValues, field: TransactionField, value: string): TransactionFormValues {
  const next = { ...values, [field]: value };
  if (field === "type" && isTransactionType(value) && isCategory(next.category)
    && !(categoriesByType[value] as readonly Category[]).includes(next.category)) {
    next.category = "";
  }
  return next;
}
/** A date string in YYYY-MM-DD form sorts like the date itself, so plain comparison is enough. */
export function isFutureDate(date: string, today: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date > today;
}
