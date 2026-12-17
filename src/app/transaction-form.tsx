"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { parseTransactionAmount, validateTransactionForm } from "../lib/transactions/validation";
import { FutureDateConfirm, isFutureDate } from "./future-date-confirm";
import { applyFieldChange, TransactionFields, type TransactionField, type TransactionFormValues } from "./transaction-fields";
import { TransactionStatus } from "./transaction-status";
import { formatTransactionNotice, transactionNoticeCookie, transactionNoticeMaxAge } from "./transactions/transaction-notice-cookie";

type Feedback = { message: string; fields?: Record<string, string> };

const saveError = "거래를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.";

// Keep the server-rendered form disabled until React can handle submissions.
const subscribeToHydration = () => () => {};

/** `today` is the user's date in Korea time, so a new transaction starts on today as a spending. */
export function TransactionForm({ today }: { today: string }) {
  const router = useRouter();
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [values, setValues] = useState<TransactionFormValues>({ amount: "", type: "EXPENSE", date: today, category: "", memo: "" });
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [confirmingDate, setConfirmingDate] = useState<string>();
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const disabled = !hydrated || pending;

  function changeField(field: TransactionField, value: string) {
    setValues(applyFieldChange(values, field, value));
    if (field === "date") setConfirmingDate(undefined);
    if (feedback?.fields?.[field] || (field === "type" && feedback?.fields?.category)) {
      const fields = { ...feedback.fields };
      delete fields[field];
      if (field === "type") delete fields.category;
      setFeedback({ ...feedback, fields });
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || submitting.current) return;

    const validation = validateTransactionForm({ ...values, memo: values.memo.trim() });
    if (!validation.ok) {
      setConfirmingDate(undefined);
      setFeedback({ message: "입력 내용을 확인해 주세요.", fields: validation.fields });
      return;
    }
    if (isFutureDate(values.date, today)) {
      setFeedback(null);
      setConfirmingDate(values.date);
      return;
    }
    void save();
  }

  async function save() {
    if (submitting.current) return;
    const payload = { ...values, amount: parseTransactionAmount(values.amount), memo: values.memo.trim() };

    submitting.current = true;
    setPending(true);
    setFeedback(null);
    setConfirmingDate(undefined);
    try {
      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.status === 201) {
        // Show the saved transaction in its month, with the notice on the list. The router may hold
        // a copy of that list from before this save (a prefetch from the home screen), so refresh it
        // after opening. The form stays disabled until the list opens, so the same transaction
        // can't be saved twice.
        const month = values.date.slice(0, 7);
        document.cookie = `${transactionNoticeCookie}=${formatTransactionNotice("created", month)}; Max-Age=${transactionNoticeMaxAge}; Path=/transactions; SameSite=Lax`;
        router.push(`/transactions?month=${month}`);
        router.refresh();
        return;
      }

      const body = await response.json();
      setFeedback({
        message: typeof body?.error?.message === "string" ? body.error.message : saveError,
        fields: body?.error?.fields,
      });
    } catch {
      setFeedback({ message: saveError });
    }
    submitting.current = false;
    setPending(false);
  }

  return (
    <section aria-labelledby="transaction-title" className="panel panel-pad motion-entry motion-step-1">
      {!hydrated && (
        <p className="feedback feedback-warning mb-4">거래를 저장하려면 JavaScript가 필요합니다.</p>
      )}
      <form method="post" noValidate onSubmit={handleSubmit} className="space-y-5">
        <TransactionFields
          variant="entry"
          values={values}
          errors={feedback?.fields}
          disabled={disabled}
          onChange={changeField}
        />

        {feedback && (
          <p role="alert" className="feedback feedback-danger motion-reveal">{feedback.fields?._form ?? feedback.message}</p>
        )}
        {confirmingDate ? (
          <FutureDateConfirm
            date={confirmingDate}
            today={today}
            disabled={disabled}
            onConfirm={() => void save()}
            onCancel={() => {
              setConfirmingDate(undefined);
              document.getElementById("date")?.focus();
            }}
          />
        ) : (
          <button type="submit" disabled={disabled} className="button button-primary w-full sm:w-auto">
            {pending ? "저장 중…" : "거래 저장"}
          </button>
        )}
        <TransactionStatus pending={pending ? "거래를 저장하고 있습니다." : undefined} />
      </form>
    </section>
  );
}
