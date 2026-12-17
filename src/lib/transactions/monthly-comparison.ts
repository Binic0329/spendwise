import { typeLabels } from "./labels";
import { getMonthRange, listMonthlyTransactions } from "./monthly";
import { summarizeMonthlyTransactions } from "./monthly-summary";

export type ComparisonLine = {
  text: string;
  /** Which way the total moved. The arrow follows this alone. */
  direction?: "UP" | "DOWN";
  /** Whether the move is good news: more income or less spending. Shown by color. */
  tone?: "GOOD" | "BAD";
  increasePercent?: string;
};

const won = new Intl.NumberFormat("ko-KR");

function describeChange(delta: bigint) {
  if (delta > 0) return `${won.format(delta)}원 증가`;
  if (delta < 0) return `${won.format(-delta)}원 감소`;
  return "0원 변동 없음";
}

function formatIncreasePercent(delta: bigint, previous: bigint) {
  const ten = BigInt(10);
  const tenths = (delta * BigInt(1000) + previous / BigInt(2)) / previous;
  if (tenths === BigInt(0)) return "<0.1%";
  const whole = won.format(tenths / ten);
  const fraction = tenths % ten;
  return fraction ? `${whole}.${fraction}%` : `${whole}%`;
}

function compareTotal(type: keyof typeof typeLabels, current: bigint, previous: bigint): ComparisonLine {
  const delta = current - previous;
  const line: ComparisonLine = { text: `${typeLabels[type]} ${describeChange(delta)}` };
  if (delta === BigInt(0)) return line;
  line.direction = delta > 0 ? "UP" : "DOWN";
  line.tone = (delta > 0) === (type === "INCOME") ? "GOOD" : "BAD";
  if (delta > 0 && previous > 0) line.increasePercent = formatIncreasePercent(delta, previous);
  return line;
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
  let comparison: ComparisonLine[];
  if (!previousRange) comparison = [{ text: "비교할 수 있는 전월이 없습니다." }];
  else if (!prior) comparison = [{ text: "전월 거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요." }];
  else if (!prior.length) comparison = [{ text: "전월에 등록된 거래가 없습니다." }];
  else {
    const previousSummary = summarizeMonthlyTransactions(prior);
    comparison = [
      compareTotal("INCOME", summary.income, previousSummary.income),
      compareTotal("EXPENSE", summary.expense, previousSummary.expense),
    ];
  }
  return { transactions, summary, comparison };
}
