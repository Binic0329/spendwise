import Link from "next/link";
import { getDatabaseClient } from "../../../../lib/db";
import { isTransactionId } from "../../../../lib/transactions/id";
import { categoryLabels, typeLabels } from "../../../../lib/transactions/labels";
import { currentMonthInKorea, getMonthRange } from "../../../../lib/transactions/monthly";
import { DeleteTransactionForm } from "./delete-form";

const currency = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });

async function loadTransaction(id: string) {
  if (!isTransactionId(id)) return { transaction: null };
  try {
    const transaction = await getDatabaseClient().transaction.findUnique({
      where: { id },
      select: { date: true, amount: true, type: true, category: true },
    });
    return { transaction };
  } catch {
    return { error: "거래를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }
}

export default async function DeleteTransactionPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [{ id }, { month: requestedMonth }] = await Promise.all([params, searchParams]);
  const result = await loadTransaction(id);
  const transaction = result.transaction;
  const date = transaction?.date.toISOString().slice(0, 10);
  const month = typeof requestedMonth === "string" && getMonthRange(requestedMonth)
    ? requestedMonth
    : date?.slice(0, 7) ?? currentMonthInKorea();

  return (
    <main className="min-h-screen px-4 py-8 text-brand-text sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">거래 삭제 확인</h1>
        <section aria-label="거래 삭제 확인 양식" className="space-y-4 rounded-2xl border border-panel-border bg-panel-surface p-5 sm:p-8">
          {transaction && date ? (
            <>
              <p>이 거래를 영구 삭제할까요? 삭제하면 복구할 수 없습니다.</p>
              <dl className="grid grid-cols-2 gap-2 rounded-lg bg-control-surface p-4 text-sm">
                <dt>거래일</dt><dd><time dateTime={date}>{date}</time></dd>
                <dt>유형</dt><dd>{typeLabels[transaction.type]}</dd>
                <dt>카테고리</dt><dd>{categoryLabels[transaction.category]}</dd>
                <dt>금액</dt><dd>{currency.format(transaction.amount)}</dd>
              </dl>
              <DeleteTransactionForm id={id} month={month} />
            </>
          ) : (
            <>
              <p role="alert" className="text-sm text-expense-text">{result.error ?? "삭제할 거래를 찾을 수 없습니다."}</p>
              <Link href={`/transactions?month=${month}`} className="text-sm font-semibold text-brand-text underline underline-offset-4">월별 거래 목록으로 돌아가기</Link>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
