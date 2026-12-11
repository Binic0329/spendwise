import { getMonthRange, listMonthlyTransactions } from "./monthly";
import { summarizeMonthlyTransactions } from "./monthly-summary";

const won = new Intl.NumberFormat("ko-KR");

function describeChange(delta: bigint) {
  if (delta > 0) return `${won.format(delta)}원 증가`;
  if (delta < 0) return `${won.format(-delta)}원 감소`;
  return "0원 변동 없음";
}

export async function loadMonthlyComparison(
  db: {
    $transaction<T>(
      read: (tx: Parameters<typeof listMonthlyTransactions>[0]) => Promise<T>,
      options: { isolationLevel: "RepeatableRead" },
    ): Promise<T>;
  },
  range: NonNullable<ReturnType<typeof getMonthRange>>,
  ownerId: string,
) {
  const previous = new Date(range.start);
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  const previousRange = getMonthRange(previous.toISOString().slice(0, 7));
  let transactions: Awaited<ReturnType<typeof listMonthlyTransactions>> | undefined;
  let prior: typeof transactions;

  try {
    prior = await db.$transaction(async tx => {
      transactions = await listMonthlyTransactions(tx, range, ownerId);
      if (previousRange) return listMonthlyTransactions(tx, previousRange, ownerId);
    }, { isolationLevel: "RepeatableRead" });
  } catch {
    // The current rows remain usable even if the transaction rolled back.
  }

  if (!transactions) return {};
  const summary = summarizeMonthlyTransactions(transactions);
  let comparison: string[];
  if (!previousRange) comparison = ["비교할 수 있는 전월이 없습니다."];
  else if (!prior) comparison = ["전월 거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요."];
  else if (!prior.length) comparison = ["전월에 등록된 거래가 없습니다."];
  else {
    const previousSummary = summarizeMonthlyTransactions(prior);
    comparison = [
      `수입 ${describeChange(summary.income - previousSummary.income)}`,
      `지출 ${describeChange(summary.expense - previousSummary.expense)}`,
    ];
  }
  return { transactions, summary, comparison };
}
