import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePilotUser } from "../../../../lib/pilot-session";
import { getDatabaseClient } from "../../../../lib/db";
import { isTransactionId } from "../../../../lib/transactions/id";
import { getMonthRange, todayInKorea } from "../../../../lib/transactions/monthly";
import { EditTransactionForm } from "./edit-form";

async function loadTransaction(id: string, ownerId: string) {
  try {
    const transaction = await getDatabaseClient().transaction.findUnique({
      where: { id, ownerId },
      select: { amount: true, type: true, date: true, category: true, memo: true },
    });
    return { transaction };
  } catch {
    return { error: "거래를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }
}

export default async function EditTransactionPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const { id } = await params;
  const { month } = await searchParams;
  if (!isTransactionId(id)) notFound();

  const { id: ownerId } = await requirePilotUser();
  const result = await loadTransaction(id, ownerId);
  if (result.transaction === null) notFound();

  const transaction = result.transaction;
  const date = transaction?.date.toISOString().slice(0, 10);
  // The list the user came from, so saving or going back returns them there.
  const returnMonth = typeof month === "string" && getMonthRange(month) ? month : date?.slice(0, 7);
  const listHref = returnMonth ? `/transactions?month=${returnMonth}` : "/transactions";

  return (
    <main id="main-content" tabIndex={-1} className="app-page form-page">
      <header className="motion-entry space-y-1">
        <Link href={listHref} className="app-link"><span aria-hidden="true" className="motion-arrow [--arrow-offset:-3px]">←</span> 월별 거래 목록으로 돌아가기</Link>
        <h1 className="page-title">거래 수정</h1>
      </header>
      <section aria-label="거래 수정 양식" className="panel panel-pad motion-entry motion-step-1">
        {transaction && date ? (
          <EditTransactionForm
            id={id}
            returnMonth={returnMonth ?? date.slice(0, 7)}
            today={todayInKorea()}
            initialValues={{ ...transaction, amount: String(transaction.amount), date, memo: transaction.memo ?? "" }}
          />
        ) : (
          <p role="alert" className="feedback feedback-danger">{result.error}</p>
        )}
      </section>
    </main>
  );
}
