"use client";

import { useActionState, useState } from "react";
import { TransactionFields, type TransactionFormValues } from "../../../transaction-fields";
import { TransactionStatus } from "../../../transaction-status";
import { saveTransactionEdit } from "./actions";

export function EditTransactionForm({ id, initialValues }: { id: string; initialValues: TransactionFormValues }) {
  const [values, setValues] = useState(initialValues);
  const [feedback, action, pending] = useActionState(saveTransactionEdit.bind(null, id), null);

  return (
    <form action={action} noValidate className="space-y-5">
      <TransactionFields
        values={values}
        errors={pending ? undefined : feedback?.fields}
        disabled={pending}
        onChange={(field, value) => setValues(current => ({ ...current, [field]: value }))}
      />
      {!pending && feedback && <p role="alert" className="feedback feedback-danger motion-reveal">{feedback.message}</p>}
      <button type="submit" disabled={pending} className="button button-primary w-full sm:w-auto">
        {pending ? "저장 중…" : "수정 저장"}
      </button>
      <TransactionStatus pending={pending ? "거래를 수정하고 있습니다." : undefined} />
    </form>
  );
}
