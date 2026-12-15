import Link from "next/link";
import { Suspense } from "react";
import { SelectionIndicator } from "../../selection-indicator";
import { DailyTrendsChart } from "./daily-trends-chart";
import { requirePilotUser } from "../../../lib/pilot-session";
import { getDatabaseClient } from "../../../lib/db";
import { chartUpperTick, getDailyTrends, recentDateRange } from "../../../lib/transactions/daily-trends";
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
    textColor: "text-income",
  },
  {
    key: "expense",
    label: "지출",
    color: "bg-expense",
    textColor: "text-expense",
  },
] as const;

export default async function TransactionTrendsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string | string[]; month?: string | string[] }>;
}) {
  const { id: ownerId } = await requirePilotUser();
  const { days, month } = await searchParams;
  const returnMonth = typeof month === "string" && getMonthRange(month) ? month : undefined;
  const period = days === "30" ? 30 : 7;
  const range = recentDateRange(period);
  const firstDate = range.start.toISOString().slice(0, 10);
  const lastDate = range.end.toISOString().slice(0, 10);

  return (
    <main id="main-content" tabIndex={-1} className="app-page">
      <header className="motion-entry flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <Link href={returnMonth ? `/transactions?month=${returnMonth}` : "/transactions"} prefetch={false} className="app-link">
            <span aria-hidden="true" className="motion-arrow [--arrow-offset:-3px]">←</span> 월별 거래 목록
          </Link>
          <h1 className="page-title">수입·지출 추이</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums text-muted">
            <time dateTime={firstDate}>{fullDate.format(range.start)}</time>
            <span>–</span>
            <time dateTime={lastDate}>
              {(range.start.getUTCFullYear() === range.end.getUTCFullYear() ? monthDay : fullDate).format(range.end)}
            </time>
          </p>
        </div>
        <nav aria-label="조회 기간" className="motion-nav inline-flex gap-1 rounded-xl border border-line bg-surface p-1">
          <SelectionIndicator selected={period} />
          {periods.map(option => (
            <Link
              key={option}
              href={`/transactions/trends?days=${option}${returnMonth ? `&month=${returnMonth}` : ""}`}
              prefetch={false}
              aria-current={period === option ? "page" : undefined}
              className="app-nav-link"
            >
              최근 {option}일
            </Link>
          ))}
        </nav>
      </header>


      <Suspense key={`${period}-${lastDate}`} fallback={<TrendsLoading />}>
        <TrendsResults range={range} period={period} lastDate={lastDate} ownerId={ownerId} />
      </Suspense>
    </main>
  );
}

function TrendsLoading() {
  return (
    <div role="status" className="motion-loading space-y-4">
      <span className="sr-only">수입·지출 추이를 불러오고 있습니다.</span>
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="motion-skeleton panel h-24 sm:h-26" />
        <div className="motion-skeleton panel h-24 sm:h-26" />
      </div>
      <div aria-hidden="true" className="panel panel-pad space-y-4">
        <div className="motion-skeleton h-6 w-32" />
        <div className="motion-skeleton h-10" />
        <div className="motion-skeleton h-49 sm:h-63" />
      </div>
    </div>
  );
}

async function TrendsResults({ range, period, lastDate, ownerId }: {
  range: ReturnType<typeof recentDateRange>;
  period: number;
  lastDate: string;
  ownerId: string;
}) {
  let trends: Awaited<ReturnType<typeof getDailyTrends>> | undefined;
  try {
    trends = await getDailyTrends(getDatabaseClient(), range, ownerId);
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
  const upperTick = chartUpperTick(max);
  return (
    <section aria-label="날짜별 수입과 지출" className="space-y-4">
      {!trends ? (
        <p role="alert" className="feedback feedback-danger">수입·지출 추이를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.</p>
      ) : (
        <>
          <dl className="motion-entry motion-step-1 grid grid-cols-2 gap-3 sm:gap-4">
            {series.map(({ key, label, color, textColor }) => (
              <div key={key} className="panel px-3.5 py-4 sm:px-6 sm:py-5">
                <dt className="flex items-center gap-2 text-sm font-medium text-secondary">
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${color}`} />{label} 합계
                </dt>
                <dd className={`metric mt-1 ${textColor}`}>{won.format(totals[key])}<span className="ml-1 text-sm font-medium text-muted">원</span></dd>
              </div>
            ))}
          </dl>

          <div className="panel motion-entry motion-step-2">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pt-4 sm:px-6 sm:pt-5">
              <h2 className="section-title">날짜별 수입과 지출</h2>
              <ul aria-hidden="true" className="flex items-center gap-3 text-xs text-muted">
                {series.map(({ key, label, color }) => (
                  <li key={key} className="flex items-center gap-1.5">
                    <span className={`size-2.5 rounded-sm ${color}`} />{label}
                  </li>
                ))}
              </ul>
            </div>
            <DailyTrendsChart key={`${period}-${lastDate}`} days={trends} upperTick={upperTick} />

            <details key={period} className="trend-disclosure group border-t border-line">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-b-xl px-4 py-3 text-sm font-semibold text-secondary hover:bg-canvas focus-visible:outline-offset-[-2px] sm:px-6">
                날짜별 금액 보기
                <span aria-hidden="true" className="mr-1 size-2 rotate-45 border-r border-b border-current motion-safe:transition-transform motion-safe:duration-(--motion-panel) motion-safe:ease-(--motion-ease) group-open:rotate-225" />
              </summary>
              <div className="max-h-80 overflow-auto px-4 pb-3 sm:px-6">
                <table aria-label="날짜별 수입과 지출 금액" className="data-table tabular-nums">
                  <thead className="sticky top-0 bg-canvas text-muted">
                    <tr className="border-y border-line">
                      <th scope="col" className="py-2.5 pl-2 font-medium">날짜</th>
                      {series.map(({ key, label, textColor }) => (
                        <th key={key} scope="col" className={`px-2 py-2.5 text-right font-semibold sm:px-3 ${textColor}`}>{label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {trends.map(day => (
                      <tr key={day.date} className={day.date === lastDate ? "bg-selected" : undefined}>
                        <th scope="row" className="whitespace-nowrap py-2.5 pl-2 font-medium"><time dateTime={day.date}>{day.date}</time></th>
                        {series.map(({ key, textColor }) => (
                          <td key={key} className={`px-2 py-2.5 text-right font-medium wrap-anywhere sm:px-3 ${textColor}`}>{won.format(day[key])}원</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        </>
      )}
    </section>
  );
}
