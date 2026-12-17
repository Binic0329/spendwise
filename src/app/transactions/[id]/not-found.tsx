import Link from "next/link";

export default function TransactionNotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="app-page form-page">
      <h1 className="page-title">거래를 찾을 수 없습니다</h1>
      <Link href="/transactions" className="app-link">월별 거래 목록으로 돌아가기</Link>
    </main>
  );
}
