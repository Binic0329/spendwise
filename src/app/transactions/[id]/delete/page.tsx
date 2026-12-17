import Link from "next/link";
import { requirePilotUser } from "../../../../lib/pilot-session";
import { getDatabaseClient } from "../../../../lib/db";
import { isTransactionId } from "../../../../lib/transactions/id";
import { categoryLabels, typeLabels } from "../../../../lib/transactions/labels";
import { currentMonthInKorea, getMonthRange } from "../../../../lib/transactions/monthly";
import { DeleteTransactionForm } from "./delete-form";

const currency = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });

async function loadTransaction(id: string, ownerId: string) {
  if (!isTransactionId(id)) return { transaction: null };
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

export default async function DeleteTransactionPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [{ id }, { month: requestedMonth }] = await Promise.all([params, searchParams]);
  const { id: ownerId } = await requirePilotUser();
  const result = await loadTransaction(id, ownerId);
  const transaction = result.transaction;
  const date = transaction?.date.toISOString().slice(0, 10);
  const month = typeof requestedMonth === "string" && getMonthRange(requestedMonth)
    ? requestedMonth
    : date?.slice(0, 7) ?? currentMonthInKorea();

  return (
    <main id="main-content" tabIndex={-1} className="app-page form-page">
      <h1 className="page-title motion-entry">거래 삭제 확인</h1>
      <section aria-label="거래 삭제 확인 양식" className="panel panel-pad motion-entry motion-step-1 space-y-5">
        {transaction && date ? (
          <>
            <p className="feedback feedback-warning">이 거래를 영구 삭제할까요? 삭제하면 복구할 수 없습니다.</p>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 rounded-lg bg-canvas p-4 text-sm [&_dd]:text-right [&_dd]:font-semibold [&_dd]:tabular-nums [&_dt]:text-muted">
              <dt>거래일</dt><dd><time dateTime={date}>{date}</time></dd>
              <dt>유형</dt><dd>{typeLabels[transaction.type]}</dd>
              <dt>카테고리</dt><dd>{categoryLabels[transaction.category]}</dd>
              <dt>금액</dt><dd>{currency.format(transaction.amount)}</dd>
              <dt>메모</dt>
              <dd className={`whitespace-pre-wrap wrap-anywhere ${transaction.memo ? "" : "font-normal! text-muted"}`}>{transaction.memo || "없음"}</dd>
            </dl>
            <DeleteTransactionForm id={id} month={month} />
          </>
        ) : (
          <>
            <p role="alert" className="feedback feedback-danger">{result.error ?? "삭제할 거래를 찾을 수 없습니다."}</p>
            <Link href={`/transactions?month=${month}`} className="app-link">월별 거래 목록으로 돌아가기</Link>
          </>
        )}
      </section>
    </main>
  );
}
