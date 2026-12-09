import Link from "next/link";
import { DailyTrendsChart } from "./daily-trends-chart";
import { getDatabaseClient } from "../../../lib/db";
import { getDailyTrends, recentDateRange } from "../../../lib/transactions/daily-trends";
import { getMonthRange } from "../../../lib/transactions/monthly";

const won = new Intl.NumberFormat("ko-KR");
const fullDate = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const monthDay = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "UTC" });
const periods = [7, 30] as const;
const series = [
  {
    key: "income",
    label: "수입",
    color: "bg-income",
    tableHeading: "bg-income-heading text-income-text",
    tableAmount: "bg-income-surface text-income-text",
  },
  {
    key: "expense",
    label: "지출",
    color: "bg-expense",
    tableHeading: "bg-expense-heading text-expense-text",
    tableAmount: "bg-expense-surface text-expense-text",
  },
] as const;

export default async function TransactionTrendsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string | string[]; month?: string | string[] }>;
}) {
  const { days, month } = await searchParams;
  const returnMonth = typeof month === "string" && getMonthRange(month) ? month : undefined;
  const period = days === "30" ? 30 : 7;
  const range = recentDateRange(period);
  let trends: Awaited<ReturnType<typeof getDailyTrends>> | undefined;
  try {
    trends = await getDailyTrends(getDatabaseClient(), range);
  } catch {
    // Keep connection and query details out of the response.
  }

  const zero = BigInt(0);
  const totals = { income: zero, expense: zero };
  let max = zero;
  for (const { income, expense } of trends ?? []) {
    totals.income += income;
    totals.expense += expense;
    if (income > max) max = income;
    if (expense > max) max = expense;
  }
  const upperTick = max + max % BigInt(2);
  const firstDate = range.start.toISOString().slice(0, 10);
  const lastDate = range.end.toISOString().slice(0, 10);

  return (
    <main className="min-h-screen bg-page-surface px-4 py-6 text-brand-text sm:px-8 sm:py-10">
      <div className="mx-auto w-full max-w-4xl">
        <header className="border-b border-panel-border pb-5 sm:pb-6">
          <Link href={returnMonth ? `/transactions?month=${returnMonth}` : "/transactions"} prefetch={false} className="text-sm font-semibold text-brand-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-text">
            <span aria-hidden="true" className="mr-2">←</span>월별 거래 목록
          </Link>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-brand-text sm:text-[2rem]">수입·지출 추이</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-medium tabular-nums text-brand-text">
                <time dateTime={firstDate}>{fullDate.format(range.start)}</time>
                <span>–</span>
                <time dateTime={lastDate}>
                  {(range.start.getUTCFullYear() === range.end.getUTCFullYear() ? monthDay : fullDate).format(range.end)}
                </time>
              </p>
            </div>
            <nav aria-label="조회 기간" className="inline-flex rounded-md border border-panel-border bg-control-surface p-0.5">
              {periods.map(option => (
                <Link
                  key={option}
                  href={`/transactions/trends?days=${option}${returnMonth ? `&month=${returnMonth}` : ""}`}
                  prefetch={false}
                  aria-current={period === option ? "page" : undefined}
                  className={`whitespace-nowrap rounded-sm px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-text ${period === option ? "bg-brand-highlight text-brand-text ring-1 ring-brand-accent ring-inset" : "text-brand-text-muted hover:bg-brand-highlight hover:text-brand-text"}`}
                >
                  최근 {option}일
                </Link>
              ))}
            </nav>
          </div>
        </header>

        <section aria-label="날짜별 수입과 지출" className="mt-5 rounded-lg border border-panel-border bg-panel-surface sm:mt-6">
          {!trends ? (
            <p role="alert" className="px-4 py-5 text-sm text-red-700 sm:px-6">수입·지출 추이를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.</p>
          ) : (
            <>
              <dl className="grid grid-cols-2 divide-x divide-divider border-b border-divider">
                {series.map(({ key, label, color }) => (
                  <div key={key} className="min-w-0 px-4 py-4 sm:px-6 sm:py-5">
                    <dt className="flex items-center gap-2 text-sm text-brand-text-muted">
                      <span aria-hidden="true" className={`size-2.5 rounded-[2px] ${color}`} />{label} 합계
                    </dt>
                    <dd className="mt-1 wrap-anywhere text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
                      {won.format(totals[key])}<span className="ml-0.5 text-sm font-medium">원</span>
                    </dd>
                  </div>
                ))}
              </dl>

              <DailyTrendsChart key={`${period}-${lastDate}`} days={trends} upperTick={upperTick} />

              <details key={period} className="group border-t border-divider">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold hover:bg-page-surface focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-text sm:px-6">
                  날짜별 금액 보기
                  <span aria-hidden="true" className="mr-1 size-2 rotate-45 border-r border-b border-current transition-transform group-open:rotate-225" />
                </summary>
                <div className="max-h-80 overflow-auto px-4 pb-3 sm:px-6">
                  <table aria-label="날짜별 수입과 지출 금액" className="w-full text-left text-sm tabular-nums">
                    <thead className="sticky top-0 bg-panel-surface text-brand-text-muted">
                      <tr className="border-y border-divider">
                        <th scope="col" className="py-2.5">날짜</th>
                        {series.map(({ key, label, tableHeading }) => (
                          <th key={key} scope="col" className={`px-2 py-2.5 text-right font-bold sm:px-3 ${tableHeading}`}>{label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-table-divider">
                      {trends.map(day => (
                        <tr key={day.date} className={day.date === lastDate ? "bg-table-current-day" : undefined}>
                          <th scope="row" className="py-2.5 font-medium"><time dateTime={day.date}>{day.date}</time></th>
                          {series.map(({ key, tableAmount }) => (
                            <td key={key} className={`px-2 py-2.5 text-right font-semibold sm:px-3 ${tableAmount}`}>{won.format(day[key])}원</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
