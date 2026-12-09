import Link from "next/link";
import { name as packageName } from "../../package.json";
import { getProjectDisplayName } from "../lib/project-info";
import { TransactionForm } from "./transaction-form";

export default function Home() {
  return (
    <main className="min-h-screen px-4 py-8 text-brand-text sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <header>
          <p className="text-sm font-semibold text-brand-text">개인 재무 분석 프로젝트</p>
          <h1 className="mt-1 text-4xl font-bold tracking-tight">{getProjectDisplayName(packageName)}</h1>
        </header>
        <TransactionForm />
        <Link href="/transactions" prefetch={false} className="inline-block text-sm font-semibold text-brand-text underline underline-offset-4">
          월별 거래 목록 보기
        </Link>
      </div>
    </main>
  );
}
