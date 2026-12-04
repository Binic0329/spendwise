import type { TransactionType } from "../../generated/prisma/enums";

export function summarizeMonthlyTransactions(transactions: readonly { type: TransactionType; amount: number }[]) {
  let income = BigInt(0);
  let expense = BigInt(0);
  for (const { type, amount } of transactions) {
    if (type === "INCOME") income += BigInt(amount);
    else expense += BigInt(amount);
  }
  return { income, expense, net: income - expense };
}
