import Form from "next/form";
import Link from "next/link";
import { ExpenseDonut } from "./expense-donut";
import { getDatabaseClient } from "../../lib/db";
import { categoryLabels, typeLabels } from "../../lib/transactions/labels";
import { currentMonthInKorea, getMonthRange, listMonthlyTransactions } from "../../lib/transactions/monthly";
import { getMonthlyComparison } from "../../lib/transactions/monthly-comparison";
import { summarizeMonthlyExpenses } from "../../lib/transactions/monthly-expenses";
import { summarizeMonthlyTransactions } from "../../lib/transactions/monthly-summary";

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
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const { month } = await searchParams;
  const defaultMonth = currentMonthInKorea();
  const selectedMonth = typeof month === "string" ? month : defaultMonth;
  const range = Array.isArray(month) ? null : getMonthRange(selectedMonth);
  let transactions: Awaited<ReturnType<typeof listMonthlyTransactions>> | undefined;
  if (range) {
    try {
      transactions = await listMonthlyTransactions(getDatabaseClient(), range);
    } catch {
      // Keep connection and query details out of the response.
    }
  }

  const summary = transactions && summarizeMonthlyTransactions(transactions);
  const comparison = range && summary && await getMonthlyComparison(getDatabaseClient(), range.start, summary);
  const expenses = transactions && summarizeMonthlyExpenses(transactions).map(({ category, amount, share }) => ({
    category,
    amount,
    label: categoryLabels[category],
    formattedAmount: `${won.format(amount)}원`,
    formattedShare: percent.format(share),
  }));

  return (
    <main className="min-h-screen px-4 py-8 text-brand-text sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <header className="space-y-2">
          <Link href="/" className="text-sm font-semibold text-brand-text underline underline-offset-4">거래 입력으로 돌아가기</Link>
          <h1 className="text-3xl font-bold tracking-tight">월별 거래 목록</h1>
          <Link href={range ? `/transactions/trends?month=${selectedMonth}` : "/transactions/trends"} prefetch={false} className="inline-block text-sm font-semibold text-brand-text underline underline-offset-4">수입·지출 추이 보기</Link>
        </header>

        <section aria-label="월별 거래 조회" className="space-y-5 rounded-2xl border border-panel-border bg-panel-surface p-5 sm:p-8">
          <Form action="/transactions" prefetch={false} className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="month" className="block text-sm font-medium">조회 월</label>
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
                className="mt-1 block w-44 max-w-full rounded-lg border border-panel-border px-3 py-2"
              />
            </div>
            <button type="submit" className="rounded-lg bg-brand-accent px-4 py-2 font-semibold text-brand-action hover:bg-brand-highlight">조회</button>
          </Form>

          {summary && (
            <section aria-labelledby="monthly-summary-title" className="space-y-2 rounded-lg bg-control-surface p-4">
              <h2 id="monthly-summary-title" className="font-semibold">월별 요약</h2>
              <dl className="grid gap-3 sm:grid-cols-3">
                {([
                  ["수입 합계", summary.income],
                  ["지출 합계", summary.expense],
                  ["순액", summary.net],
                ] as const).map(([label, amount]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-sm text-brand-text-muted">{label}</dt>
                    <dd className="break-words font-semibold tabular-nums">{won.format(amount)}원</dd>
                  </div>
                ))}
              </dl>
              {comparison && (
                <div className="border-t border-divider pt-2 text-sm text-brand-text-muted">
                  <h3 className="font-semibold">전월 대비</h3>
                  {comparison.map(line => <p key={line}>{line}</p>)}
                </div>
              )}
            </section>
          )}

          {expenses && (
            <section aria-labelledby="monthly-expenses-title" className="space-y-2 rounded-lg bg-control-surface p-4">
              <h2 id="monthly-expenses-title" className="font-semibold">카테고리별 지출</h2>
              {expenses.length === 0 ? (
                <p className="text-sm text-brand-text-muted">이 달에는 지출이 없습니다.</p>
              ) : (
                <>
                  <ExpenseDonut key={selectedMonth} expenses={expenses} />
                  <div className="overflow-x-auto">
                    <table aria-labelledby="monthly-expenses-title" aria-describedby="monthly-expenses-rounding" className="w-full text-left text-sm">
                      <thead className="border-b border-panel-border text-brand-text-muted">
                        <tr>
                          <th scope="col" className="py-2 pr-2">카테고리</th>
                          <th scope="col" className="py-2 pr-2 text-right">지출 금액</th>
                          <th scope="col" className="py-2 text-right">지출 비율</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-divider">
                        {expenses.map(({ category, label, formattedAmount, formattedShare }) => (
                          <tr key={category}>
                            <th scope="row" className="py-2 pr-2 font-medium">{label}</th>
                            <td className="py-2 pr-2 text-right tabular-nums">{formattedAmount}</td>
                            <td className="py-2 text-right tabular-nums">{formattedShare}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p id="monthly-expenses-rounding" className="text-sm text-brand-text-muted">
                    비율은 소수점 첫째 자리까지 반올림하므로 합이 100%와 다를 수 있습니다.
                  </p>
                </>
              )}
            </section>
          )}

          {!range ? (
            <p role="alert" className="text-sm text-expense-text">조회할 월을 YYYY-MM 형식으로 선택해 주세요.</p>
          ) : !transactions ? (
            <p role="alert" className="text-sm text-expense-text">거래를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.</p>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-brand-text-muted">{selectedMonth}에 등록된 거래가 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="pb-2 text-left font-medium">{selectedMonth} 거래 내역</caption>
                <thead className="border-b border-panel-border text-brand-text-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-2">거래일</th>
                    <th scope="col" className="py-2 pr-2">유형</th>
                    <th scope="col" className="py-2 pr-2">카테고리</th>
                    <th scope="col" className="py-2 text-right">금액</th>
                    <th scope="col" className="py-2 pl-2 text-right">관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {transactions.map(transaction => (
                    <tr key={transaction.id}>
                      <td className="whitespace-nowrap py-3 pr-2"><time dateTime={transaction.date}>{transaction.date}</time></td>
                      <td className="py-3 pr-2">{typeLabels[transaction.type]}</td>
                      <td className="py-3 pr-2">{categoryLabels[transaction.category]}</td>
                      <td className="whitespace-nowrap py-3 text-right tabular-nums">{currency.format(transaction.amount)}</td>
                      <td className="whitespace-nowrap py-3 pl-2 text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={`/transactions/${transaction.id}/edit`} prefetch={false} className="rounded-md bg-income-surface px-2 py-1 font-semibold text-income-text hover:bg-income-heading hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">수정</Link>
                          <Link href={`/transactions/${transaction.id}/delete?month=${selectedMonth}`} prefetch={false} className="rounded-md bg-expense-surface px-2 py-1 font-semibold text-expense-text hover:bg-expense-heading hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">삭제</Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
