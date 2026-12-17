import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { ExpenseDonut } from "./expense-donut";
import { TransactionNotice } from "./transaction-notice";
import { transactionNoticeCookie } from "./transaction-notice.server";
import { requirePilotUser } from "../../lib/pilot-session";
import { getDatabaseClient } from "../../lib/db";
import { categoryLabels, typeLabels } from "../../lib/transactions/labels";
import { currentMonthInKorea, getMonthRange } from "../../lib/transactions/monthly";
import { loadMonthlyComparison } from "../../lib/transactions/monthly-comparison";
import { summarizeMonthlyExpenses } from "../../lib/transactions/monthly-expenses";

const won = new Intl.NumberFormat("ko-KR");
const currency = new Intl.NumberFormat("ko-KR", {
  style: "currency",
  currency: "KRW",
});
const percent = new Intl.NumberFormat("ko-KR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[]; notice?: string | string[] }>;
}) {
  const { id: ownerId } = await requirePilotUser();
  const { month, notice } = await searchParams;
  const defaultMonth = currentMonthInKorea();
  const selectedMonth = typeof month === "string" ? month : defaultMonth;
  const range = Array.isArray(month) ? null : getMonthRange(selectedMonth);

  return (
    <main id="main-content" tabIndex={-1} className="app-page">
      <section aria-label="월별 거래 조회" className="space-y-6">
        <header className="motion-entry flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h1 className="page-title">월별 거래 목록</h1>
            <Link href={range ? `/transactions/trends?month=${selectedMonth}` : "/transactions/trends"} prefetch={false} className="app-link">
              수입·지출 추이 보기 <span aria-hidden="true" className="motion-arrow">→</span>
            </Link>
          </div>

          <Form action="/transactions" prefetch={false} className="flex max-w-full items-end gap-2">
            <div className="min-w-0">
              <label htmlFor="month" className="mb-1.5 block text-sm font-medium text-secondary">조회 월</label>
              <input
                key={selectedMonth}
                id="month"
                name="month"
                type="month"
                required
                autoComplete="off"
                pattern="[0-9]{4}-(0[1-9]|1[0-2])"
                placeholder="YYYY-MM"
                min="0001-01"
                max="9999-12"
                defaultValue={range ? selectedMonth : defaultMonth}
                className="control block w-44"
              />
            </div>
            <button type="submit" className="button button-primary shrink-0">조회</button>
          </Form>
        </header>

        {range ? (
          <Suspense key={selectedMonth} fallback={<MonthlyLoading />}>
            <MonthlyResults month={selectedMonth} range={range} ownerId={ownerId} />
          </Suspense>
        ) : (
          <p role="alert" className="feedback feedback-danger">조회할 월을 다시 선택해 주세요. 예: 2026-12</p>
        )}
      </section>
      <TransactionNotice
        key={selectedMonth}
        month={selectedMonth}
        cookieName={transactionNoticeCookie}
        created={range !== null && notice === "created"}
      />
    </main>
  );
}

function MonthlyLoading() {
  return (
    <div role="status" className="motion-loading space-y-6">
      <span className="sr-only">월별 거래를 불러오고 있습니다.</span>
      <div aria-hidden="true" className="panel panel-pad">
        <div className="motion-skeleton mb-4 h-6 w-24" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="motion-skeleton h-19 sm:h-23" />
          <div className="motion-skeleton h-19 sm:h-23" />
          <div className="motion-skeleton col-span-2 h-19 sm:col-span-1 sm:h-23" />
        </div>
        <div className="motion-skeleton mt-4 h-7 w-1/2" />
      </div>
      <div aria-hidden="true" className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.56fr)]">
        <div className="panel panel-pad space-y-4">
          <div className="motion-skeleton h-6 w-24" />
          <div className="motion-skeleton h-44" />
        </div>
        <div className="panel panel-pad">
          <div className="motion-skeleton mb-4 h-6 w-28" />
          <div className="motion-skeleton mx-auto size-40 rounded-full" />
        </div>
      </div>
    </div>
  );
}

async function MonthlyResults({ month: selectedMonth, range, ownerId }: {
  month: string;
  ownerId: string;
  range: NonNullable<ReturnType<typeof getMonthRange>>;
}) {
  let monthly: Awaited<ReturnType<typeof loadMonthlyComparison>> = {};
  try {
    monthly = await loadMonthlyComparison(getDatabaseClient(), range, ownerId);
  } catch {
    // Keep connection details out of the response.
  }

  const { transactions, summary, comparison } = monthly;
  const expenses = transactions && summarizeMonthlyExpenses(transactions).map(({ category, amount, share }) => ({
    category,
    amount,
    label: categoryLabels[category],
    formattedAmount: `${won.format(amount)}원`,
    formattedShare: percent.format(share),
  }));

  return (
    <div className="space-y-6">
      {summary && (
        <section aria-labelledby="monthly-summary-title" className="panel panel-pad motion-entry motion-step-1">
          <h2 id="monthly-summary-title" className="section-title mb-4">월별 요약</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {([
              ["수입 합계", summary.income, "bg-income", "bg-income-surface", "text-income"],
              ["지출 합계", summary.expense, "bg-expense", "bg-expense-surface", "text-expense"],
              ["순액", summary.net, "bg-primary", "bg-canvas col-span-2 sm:col-span-1", "text-ink"],
            ] as const).map(([label, amount, indicator, surface, valueColor]) => (
              <div key={label} className={`min-w-0 rounded-lg p-3 sm:p-4 ${surface}`}>
                <dt className="flex items-center gap-2 text-sm font-medium text-secondary">
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${indicator}`} />
                  {label}
                </dt>
                <dd className={`metric mt-1 ${valueColor}`}>{won.format(amount)}<span className="ml-1 text-sm font-medium text-muted">원</span></dd>
              </div>
            ))}
          </dl>
          {comparison && (
            <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-line pt-3 text-sm text-muted">
              <h3 className="font-semibold text-secondary">전월 대비</h3>
              {comparison.map(({ text, direction, tone, increasePercent }) => (
                // The arrow only says which way the amount moved. The color says whether that is good:
                // more income or less spending is green, less income or more spending is red.
                <p key={text} className={`tabular-nums ${tone === "GOOD" ? "font-bold text-success" : tone === "BAD" ? "font-bold text-danger" : ""}`}>
                  <span>{text}</span>
                  {increasePercent && <span>{" "}({increasePercent})</span>}
                  {direction && <span aria-hidden="true" data-direction={direction}>{"\u00a0"}{direction === "UP" ? "↑" : "↓"}</span>}
                </p>
              ))}
            </div>
          )}
        </section>
      )}

      {!transactions ? (
        <p role="alert" className="feedback feedback-danger">거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.</p>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.56fr)]">
          <section aria-labelledby="transaction-list-title" className="panel motion-entry motion-step-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-4 sm:px-6">
              <h2 id="transaction-list-title" className="section-title">거래 내역</h2>
              <p className="text-sm font-bold tabular-nums text-muted">{selectedMonth} · {transactions.length}건</p>
            </div>
            {transactions.length === 0 ? (
              <p className="border-t border-line px-4 py-5 text-sm text-muted sm:px-6">{selectedMonth}에 등록된 거래가 없습니다.</p>
            ) : (
              <table role="table" aria-labelledby="transaction-list-title" className="data-table ledger-table">
                <caption className="sr-only">{selectedMonth} 거래 내역</caption>
                <thead role="rowgroup" className="sr-only text-muted sm:not-sr-only">
                  <tr role="row" className="border-y border-line bg-canvas">
                    <th scope="col" role="columnheader" className="py-2.5 pl-6 pr-2 font-medium">거래일</th>
                    <th scope="col" role="columnheader" className="py-2.5 pr-2 font-medium">유형</th>
                    <th scope="col" role="columnheader" className="py-2.5 pr-2 font-medium">카테고리</th>
                    <th scope="col" role="columnheader" className="py-2.5 pr-2 text-right font-medium">금액</th>
                    <th scope="col" role="columnheader" className="py-2.5 pr-4 text-right font-medium">관리</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-line border-t border-line sm:border-0">
                  {transactions.map(transaction => (
                    <tr role="row" key={transaction.id} className="relative hover:bg-canvas/60">
                      <td role="cell" className="ledger-date whitespace-nowrap text-xs tabular-nums text-muted sm:py-2 sm:pl-6 sm:pr-2 sm:text-sm">
                        <time dateTime={transaction.date}>{transaction.date}</time>
                      </td>
                      <td role="cell" className="ledger-type sm:py-2 sm:pr-2">
                        <span className={`inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ${transaction.type === "INCOME" ? "bg-income-surface text-income" : "bg-expense-surface text-expense"}`}>
                          {typeLabels[transaction.type]}
                        </span>
                      </td>
                      <td role="cell" className="ledger-category min-w-0 sm:py-2 sm:pr-2">
                        {/* The link covers the whole row, so tapping anywhere outside the buttons opens the detail view. */}
                        <Link
                          href={`/transactions/${transaction.id}?month=${selectedMonth}`}
                          prefetch={false}
                          className="font-semibold wrap-anywhere after:absolute after:inset-0 hover:underline"
                        >
                          {categoryLabels[transaction.category]}<span className="sr-only"> 상세 보기</span>
                        </Link>
                        {transaction.memo && (
                          <p className="ledger-memo line-clamp-1 text-xs text-muted wrap-anywhere">{transaction.memo}</p>
                        )}
                      </td>
                      <td role="cell" className={`ledger-amount text-right font-semibold wrap-anywhere tabular-nums sm:py-2 sm:pr-2 ${transaction.type === "INCOME" ? "text-income" : "text-expense"}`}>{currency.format(transaction.amount)}</td>
                      <td role="cell" className="ledger-actions sm:pr-3">
                        <div className="relative z-10 flex justify-end">
                          <Link href={`/transactions/${transaction.id}/edit?month=${selectedMonth}`} prefetch={false} className="row-action text-edit hover:bg-edit-surface hover:text-edit-hover active:bg-edit-surface active:text-edit-hover">수정</Link>
                          <Link href={`/transactions/${transaction.id}/delete?month=${selectedMonth}`} prefetch={false} className="row-action row-action-delete">삭제</Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {expenses && (
            <section id="monthly-expenses" aria-labelledby="monthly-expenses-title" className="panel panel-pad motion-entry motion-step-3 space-y-3">
              <h2 id="monthly-expenses-title" className="section-title">카테고리별 지출</h2>
              {expenses.length === 0 ? (
                <p className="text-sm text-muted">이 달에는 지출이 없습니다.</p>
              ) : (
                <>
                  <ExpenseDonut key={selectedMonth} expenses={expenses} />
                  <p id="monthly-expenses-rounding" className="text-xs leading-relaxed text-muted">
                    비율은 소수점 첫째 자리까지 반올림하므로 합이 100%와 다를 수 있습니다.
                  </p>
                </>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
