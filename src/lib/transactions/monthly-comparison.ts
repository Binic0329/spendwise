import { getMonthRange, listMonthlyTransactions } from "./monthly";
import { summarizeMonthlyTransactions } from "./monthly-summary";

const won = new Intl.NumberFormat("ko-KR");

function describeChange(delta: bigint) {
  if (delta > 0) return `${won.format(delta)}원 증가`;
  if (delta < 0) return `${won.format(-delta)}원 감소`;
  return "0원 변동 없음";
}

export async function getMonthlyComparison(
  db: Parameters<typeof listMonthlyTransactions>[0],
  start: Date,
  current: ReturnType<typeof summarizeMonthlyTransactions>,
) {
  const previous = new Date(start);
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  const range = getMonthRange(previous.toISOString().slice(0, 7));
  if (!range) return ["비교할 수 있는 전월이 없습니다."];

  try {
    const rows = await listMonthlyTransactions(db, range);
    if (!rows.length) return ["전월에 등록된 거래가 없습니다."];
    const prior = summarizeMonthlyTransactions(rows);
    return [
      `수입 ${describeChange(current.income - prior.income)}`,
      `지출 ${describeChange(current.expense - prior.expense)}`,
    ];
  } catch {
    return ["전월 거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요."];
  }
}
