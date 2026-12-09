import type { Category, TransactionType } from "../../generated/prisma/enums";

export function summarizeMonthlyExpenses(
  transactions: readonly { type: TransactionType; category: Category; amount: number }[],
) {
  const amounts = new Map<Category, bigint>();
  const zero = BigInt(0);
  let total = zero;

  for (const { type, category, amount } of transactions) {
    if (type !== "EXPENSE") continue;

    const expense = BigInt(amount);
    amounts.set(category, (amounts.get(category) ?? zero) + expense);
    total += expense;
  }

  if (total === zero) return [];

  const scale = 1000;
  const halfTotal = total / BigInt(2);

  return Array.from(amounts, ([category, amount]) => ({
    category,
    amount,
    // Round to the nearest tenth of a percentage point using integer arithmetic.
    share: Number((amount * BigInt(scale) + halfTotal) / total) / scale,
  })).sort((a, b) => {
    if (a.amount === b.amount) return a.category.localeCompare(b.category, "en");
    return a.amount > b.amount ? -1 : 1;
  });
}
