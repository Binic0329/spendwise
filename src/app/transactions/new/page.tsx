import Link from "next/link";
import { requirePilotUser } from "../../../lib/pilot-session";
import { todayInKorea } from "../../../lib/transactions/monthly";
import { TransactionForm } from "../../transaction-form";

export default async function NewTransactionPage() {
  await requirePilotUser();
  return (
    <main id="main-content" tabIndex={-1} className="app-page form-page">
      <header className="motion-entry flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h1 id="transaction-title" className="page-title">거래 입력</h1>
        <Link href="/transactions" prefetch={false} className="app-link">
          월별 거래 목록 보기 <span aria-hidden="true" className="motion-arrow">→</span>
        </Link>
      </header>
      <TransactionForm today={todayInKorea()} />
    </main>
  );
}
