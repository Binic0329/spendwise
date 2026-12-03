"use client";

import { useActionState, useState } from "react";
import { TransactionFields, type TransactionFormValues } from "../../../transaction-fields";
import { saveTransactionEdit } from "./actions";

export function EditTransactionForm({ id, initialValues }: { id: string; initialValues: TransactionFormValues }) {
  const [values, setValues] = useState(initialValues);
  const [feedback, action, pending] = useActionState(saveTransactionEdit.bind(null, id), null);

  return (
    <form action={action} noValidate className="space-y-4">
      <TransactionFields
        values={values}
        errors={pending ? undefined : feedback?.fields}
        disabled={pending}
        onChange={(field, value) => setValues(current => ({ ...current, [field]: value }))}
      />
      {!pending && feedback && <p role="alert" className="text-sm font-medium text-red-700">{feedback.message}</p>}
      <button type="submit" disabled={pending} className="w-full rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 sm:w-auto">
        {pending ? "저장 중…" : "수정 저장"}
      </button>
    </form>
  );
}
