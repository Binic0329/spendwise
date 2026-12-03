import Link from "next/link";

export default function TransactionNotFound() {
  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-8 text-slate-900">
      <h1 className="text-2xl font-bold">거래를 찾을 수 없습니다</h1>
      <Link href="/transactions" className="text-sm font-semibold text-emerald-800 underline underline-offset-4">월별 거래 목록으로 돌아가기</Link>
    </main>
  );
}
