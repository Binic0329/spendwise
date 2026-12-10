"use client";

import Link from "next/link";
import { useActionState } from "react";
import { TransactionStatus } from "../../../transaction-status";
import { deleteTransaction } from "./actions";

export function DeleteTransactionForm({ id, month }: { id: string; month: string }) {
  const [feedback, action, pending] = useActionState(deleteTransaction.bind(null, id, month), null);

  return (
    <form action={action} className="space-y-4">
      {feedback && !pending && <p role="alert" className="feedback feedback-danger motion-reveal">{feedback.message}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className={pending ? "invisible" : undefined}>
          <Link href={`/transactions?month=${month}`} className="button button-secondary">
            취소
          </Link>
        </span>
        <button
          type="submit"
          name="confirm"
          value="delete"
          disabled={pending}
          className="button button-danger"
        >
          {pending ? "삭제 중…" : "거래 삭제"}
        </button>
      </div>
      <TransactionStatus pending={pending ? "거래를 삭제하고 있습니다." : undefined} />
    </form>
  );
}
