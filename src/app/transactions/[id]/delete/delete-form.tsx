"use client";

import Link from "next/link";
import { useActionState } from "react";
import { deleteTransaction } from "./actions";

export function DeleteTransactionForm({ id, month }: { id: string; month: string }) {
  const [feedback, action, pending] = useActionState(deleteTransaction.bind(null, id, month), null);

  return (
    <form action={action} className="space-y-4">
      {feedback && !pending && <p role="alert" className="text-sm font-medium text-expense-text">{feedback.message}</p>}
      <div className="flex flex-wrap items-center gap-4">
        {!pending && (
          <Link href={`/transactions?month=${month}`} className="font-semibold text-brand-text underline underline-offset-4">
            취소
          </Link>
        )}
        <button
          type="submit"
          name="confirm"
          value="delete"
          disabled={pending}
          className="rounded-lg bg-expense px-5 py-2.5 font-semibold text-white hover:bg-expense-text disabled:opacity-60"
        >
          {pending ? "삭제 중…" : "거래 삭제"}
        </button>
      </div>
    </form>
  );
}
