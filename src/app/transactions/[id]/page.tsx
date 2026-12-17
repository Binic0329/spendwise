import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePilotUser } from "../../../lib/pilot-session";
import { getDatabaseClient } from "../../../lib/db";
import { isTransactionId } from "../../../lib/transactions/id";
import { categoryLabels, typeLabels } from "../../../lib/transactions/labels";
import { getMonthRange } from "../../../lib/transactions/monthly";

const currency = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });

async function loadTransaction(id: string, ownerId: string) {
  try {
    const transaction = await getDatabaseClient().transaction.findUnique({
      where: { id, ownerId },
      select: { date: true, amount: true, type: true, category: true, memo: true },
    });
    return { transaction };
  } catch {
    return { error: "거래를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }
}

export default async function TransactionDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [{ id }, { month: requestedMonth }] = await Promise.all([params, searchParams]);
  if (!isTransactionId(id)) notFound();

  const { id: ownerId } = await requirePilotUser();
  const result = await loadTransaction(id, ownerId);
  if (result.transaction === null) notFound();

  const transaction = result.transaction;
  const date = transaction?.date.toISOString().slice(0, 10);
  // Keep the list the user came from, so edit, delete and back all return there.
  const month = typeof requestedMonth === "string" && getMonthRange(requestedMonth) ? requestedMonth : date?.slice(0, 7);
  const monthQuery = month ? `?month=${month}` : "";

  return (
    <main id="main-content" tabIndex={-1} className="app-page form-page">
      <header className="motion-entry space-y-1">
        <Link href={`/transactions${monthQuery}`} className="app-link">
          <span aria-hidden="true" className="motion-arrow [--arrow-offset:-3px]">←</span> 월별 거래 목록으로 돌아가기
        </Link>
        <h1 className="page-title">거래 상세</h1>
      </header>
      <section aria-label="거래 상세 내용" className="panel panel-pad motion-entry motion-step-1 space-y-5">
        {transaction && date ? (
          <>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 rounded-lg bg-canvas p-4 text-sm [&_dt]:text-muted">
              <dt>거래일</dt><dd className="font-semibold tabular-nums"><time dateTime={date}>{date}</time></dd>
              <dt>유형</dt>
              <dd>
                <span className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-medium ${transaction.type === "INCOME" ? "bg-income-surface text-income" : "bg-expense-surface text-expense"}`}>
                  {typeLabels[transaction.type]}
                </span>
              </dd>
              <dt>카테고리</dt><dd className="font-semibold">{categoryLabels[transaction.category]}</dd>
              <dt>금액</dt>
              <dd className={`font-semibold tabular-nums ${transaction.type === "INCOME" ? "text-income" : "text-expense"}`}>{currency.format(transaction.amount)}</dd>
              <dt>메모</dt>
              <dd className={`whitespace-pre-wrap wrap-anywhere ${transaction.memo ? "" : "text-muted"}`}>{transaction.memo || "없음"}</dd>
            </dl>
            <div className="flex flex-wrap justify-end gap-2">
              <Link href={`/transactions/${id}/edit${monthQuery}`} prefetch={false} className="button button-secondary">수정</Link>
              <Link href={`/transactions/${id}/delete${monthQuery}`} prefetch={false} className="button button-delete">삭제</Link>
            </div>
          </>
        ) : (
          <p role="alert" className="feedback feedback-danger">{result.error}</p>
        )}
      </section>
    </main>
  );
}
