import type { PrismaClient } from "../../generated/prisma/client";
import type { TransactionType } from "../../generated/prisma/enums";

const koreanDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function recentDateRange(days: 7 | 30, now = new Date()) {
  const end = new Date(`${koreanDate.format(now)}T00:00:00.000Z`);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return { start, end };
}

type DateRange = ReturnType<typeof recentDateRange>;

export function summarizeDailyTrends(
  range: DateRange,
  transactions: readonly { date: Date; amount: number; type: TransactionType }[],
) {
  const days = new Map<string, { date: string; income: bigint; expense: bigint }>();
  for (const day = new Date(range.start); day <= range.end; day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    days.set(date, { date, income: BigInt(0), expense: BigInt(0) });
  }

  for (const { date, amount, type } of transactions) {
    const day = days.get(date.toISOString().slice(0, 10));
    if (!day) continue;
    if (type === "INCOME") day.income += BigInt(amount);
    else day.expense += BigInt(amount);
  }

  return [...days.values()];
}

const upperTickSteps = [10, 12, 16, 20, 24, 30, 40, 50, 60, 80, 100].map(step => BigInt(step));

// 막대가 눈금 맨 위에 닿지 않도록 최댓값보다 10% 이상 넉넉하고, 절반 눈금도 정수로 떨어지는 값을 고릅니다.
export function chartUpperTick(max: bigint) {
  if (max <= BigInt(0)) return BigInt(0);
  const target = (max * BigInt(11) + BigInt(9)) / BigInt(10);
  if (target < BigInt(10)) return target + (target % BigInt(2));
  const unit = BigInt(10) ** BigInt(target.toString().length - 2);
  return upperTickSteps.map(step => step * unit).find(tick => tick >= target) ?? target;
}

export async function getDailyTrends(db: Pick<PrismaClient, "transaction">, range: DateRange, ownerId: string) {
  const transactions = await db.transaction.findMany({
    where: { ownerId, date: { gte: range.start, lte: range.end } },
    select: { date: true, amount: true, type: true },
  });
  return summarizeDailyTrends(range, transactions);
}
