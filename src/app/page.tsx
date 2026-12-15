import Link from "next/link";
import { getDatabaseClient } from "../lib/db";
import { requirePilotUser } from "../lib/pilot-session";
import { getDailyTrends, recentDateRange } from "../lib/transactions/daily-trends";
import { categoryLabels } from "../lib/transactions/labels";
import { getMonthRange } from "../lib/transactions/monthly";
import { loadMonthlyComparison } from "../lib/transactions/monthly-comparison";
import { summarizeMonthlyExpenses } from "../lib/transactions/monthly-expenses";

const won = new Intl.NumberFormat("ko-KR");
const percent = new Intl.NumberFormat("ko-KR", { style: "percent", maximumFractionDigits: 1 });
const card = "panel panel-pad block space-y-3 hover:border-control-line";

export default async function Home() {
  const user = await requirePilotUser();
  const range = recentDateRange(7);
  const month = range.end.toISOString().slice(0, 7);
  const monthRange = getMonthRange(month)!;
  const monthlyHref = `/transactions?month=${month}`;
  const db = getDatabaseClient();
  const [monthlyResult, trendsResult] = await Promise.allSettled([
    loadMonthlyComparison(db, monthRange, user.id),
    getDailyTrends(db, range, user.id),
  ]);
  const monthly = monthlyResult.status === "fulfilled" ? monthlyResult.value : {};
  const trends = trendsResult.status === "fulfilled" ? trendsResult.value : undefined;
  const expenses = monthly.transactions && summarizeMonthlyExpenses(monthly.transactions).slice(0, 3);
  const peak = Math.max(1, ...(trends ?? []).flatMap(day => [Number(day.income), Number(day.expense)]));

  return (
    <main id="main-content" tabIndex={-1} className="app-page space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">가계부 홈</h1>
        <Link href="/transactions/new" className="button button-primary">거래 등록</Link>
      </header>

      <Link href={monthlyHref} className={card}>
        <h2 className="section-title">이번 달 요약</h2>
        {monthly.summary ? (
          <>
            <dl className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-income-surface p-3"><dt>수입 합계</dt><dd className="metric text-income">{won.format(monthly.summary.income)}원</dd></div>
              <div className="rounded-lg bg-expense-surface p-3"><dt>지출 합계</dt><dd className="metric text-expense">{won.format(monthly.summary.expense)}원</dd></div>
              <div className="rounded-lg bg-canvas p-3"><dt>순액</dt><dd className="metric">{won.format(monthly.summary.net)}원</dd></div>
            </dl>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span className="font-semibold text-secondary">전월 대비</span>
              {monthly.comparison?.map(({ text }) => <span key={text}>{text}</span>)}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">이번 달 요약을 불러오지 못했습니다.</p>
        )}
        <p className="app-link">월별 내역 보기 <span aria-hidden="true">→</span></p>
      </Link>

      <div className="grid gap-5 sm:grid-cols-2">
        <Link href={`/transactions/trends?days=7&month=${month}`} className={card}>
          <h2 className="section-title">최근 7일 수입·지출</h2>
          {trends ? (
            <>
              <p className="text-sm text-muted">수입 {won.format(trends.reduce((total, day) => total + day.income, BigInt(0)))}원 · 지출 {won.format(trends.reduce((total, day) => total + day.expense, BigInt(0)))}원</p>
              <div aria-hidden="true" className="grid grid-cols-7 gap-2">
                {trends.map(day => (
                  <div key={day.date} className="text-center text-xs text-muted">
                    <div className="flex h-12 items-end justify-center gap-1 border-b border-line">
                      <span className="w-2.5 rounded-t-sm bg-income" style={{ height: `${Number(day.income) / peak * 100}%` }} />
                      <span className="w-2.5 rounded-t-sm bg-expense" style={{ height: `${Number(day.expense) / peak * 100}%` }} />
                    </div>
                    <span>{day.date.slice(-2)}일</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">추이를 불러오지 못했습니다.</p>
          )}
          <p className="app-link">추이 상세 보기 <span aria-hidden="true">→</span></p>
        </Link>

        <Link href={`${monthlyHref}#monthly-expenses`} className={card}>
          <h2 className="section-title">주요 지출 카테고리</h2>
          {expenses?.length ? (
            <dl className="space-y-2 text-sm">
              {expenses.map(expense => (
                <div key={expense.category} className="flex flex-wrap justify-between gap-x-3">
                  <dt>{categoryLabels[expense.category]}</dt>
                  <dd className="tabular-nums">{won.format(expense.amount)}원 <span className="text-muted">({percent.format(expense.share)})</span></dd>
                </div>
              ))}
            </dl>
          ) : <p className="text-sm text-muted">{expenses ? "이 달에는 지출이 없습니다." : "지출 카테고리를 불러오지 못했습니다."}</p>}
          <p className="app-link">카테고리별 지출 보기 <span aria-hidden="true">→</span></p>
        </Link>
      </div>
    </main>
  );
}
