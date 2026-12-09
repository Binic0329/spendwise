import Link from "next/link";
import { notFound } from "next/navigation";
import { getDatabaseClient } from "../../../../lib/db";
import { isTransactionId } from "../../../../lib/transactions/id";
import { EditTransactionForm } from "./edit-form";

async function loadTransaction(id: string) {
  try {
    const transaction = await getDatabaseClient().transaction.findUnique({
      where: { id },
      select: { amount: true, type: true, date: true, category: true, memo: true },
    });
    return { transaction };
  } catch {
    return { error: "거래를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }
}

export default async function EditTransactionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTransactionId(id)) notFound();

  const result = await loadTransaction(id);
  if (result.transaction === null) notFound();

  const transaction = result.transaction;
  const date = transaction?.date.toISOString().slice(0, 10);
  const listHref = date ? `/transactions?month=${date.slice(0, 7)}` : "/transactions";

  return (
    <main className="min-h-screen px-4 py-8 text-brand-text sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <header className="space-y-2">
          <Link href={listHref} className="text-sm font-semibold text-brand-text underline underline-offset-4">월별 거래 목록으로 돌아가기</Link>
          <h1 className="text-3xl font-bold tracking-tight">거래 수정</h1>
        </header>
        <section aria-label="거래 수정 양식" className="rounded-2xl border border-panel-border bg-panel-surface p-5 sm:p-8">
          {transaction && date ? (
            <EditTransactionForm
              id={id}
              initialValues={{ ...transaction, amount: String(transaction.amount), date, memo: transaction.memo ?? "" }}
            />
          ) : (
            <p role="alert" className="text-sm text-expense-text">{result.error}</p>
          )}
        </section>
      </div>
    </main>
  );
}
