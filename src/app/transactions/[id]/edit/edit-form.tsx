"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { validateTransactionForm } from "../../../../lib/transactions/validation";
import { FutureDateConfirm, isFutureDate } from "../../../future-date-confirm";
import { applyFieldChange, TransactionFields, type TransactionFormValues } from "../../../transaction-fields";
import { TransactionStatus } from "../../../transaction-status";
import { saveTransactionEdit } from "./actions";

export function EditTransactionForm({ id, initialValues, returnMonth, today }: {
  id: string;
  initialValues: TransactionFormValues;
  /** The month of the list the user came from. */
  returnMonth: string;
  /** Today in Korea time, to ask before saving a later date. */
  today: string;
}) {
  const [values, setValues] = useState(initialValues);
  const [confirmingDate, setConfirmingDate] = useState<string>();
  const [feedback, action, pending] = useActionState(saveTransactionEdit.bind(null, id), null);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmedDate = useRef<string>(undefined);

  return (
    <form
      ref={formRef}
      action={action}
      noValidate
      className="space-y-5"
      onSubmit={event => {
        // A later date than today is often a typo, so ask once before saving it. Input with other
        // problems goes straight to the server, which names every problem first.
        event.preventDefault();
        if (isFutureDate(values.date, today) && confirmedDate.current !== values.date && validateTransactionForm(values).ok) {
          setConfirmingDate(values.date);
          return;
        }
        // React resets a form after running its `action`, which would put the selects back to their
        // first values. Calling the action here keeps what the user chose when saving fails.
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="returnMonth" value={returnMonth} />
      <TransactionFields
        values={values}
        savedCategory={initialValues.category}
        errors={pending ? undefined : feedback?.fields}
        disabled={pending}
        onChange={(field, value) => {
          setValues(current => applyFieldChange(current, field, value));
          if (field === "date") setConfirmingDate(undefined);
        }}
      />
      {!pending && feedback && <p role="alert" className="feedback feedback-danger motion-reveal">{feedback.message}</p>}
      {confirmingDate && !pending ? (
        <FutureDateConfirm
          date={confirmingDate}
          today={today}
          disabled={pending}
          onConfirm={() => {
            confirmedDate.current = confirmingDate;
            setConfirmingDate(undefined);
            formRef.current?.requestSubmit();
          }}
          onCancel={() => {
            setConfirmingDate(undefined);
            document.getElementById("date")?.focus();
          }}
        />
      ) : (
        <button type="submit" disabled={pending} className="button button-primary w-full sm:w-auto">
          {pending ? "저장 중…" : "수정 저장"}
        </button>
      )}
      <TransactionStatus pending={pending ? "거래를 수정하고 있습니다." : undefined} />
    </form>
  );
}
