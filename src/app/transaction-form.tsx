"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { parseTransactionAmount, validateTransaction } from "../lib/transactions/validation";
import { TransactionFields, type TransactionField } from "./transaction-fields";

const initialValues = { amount: "", type: "", date: "", category: "", memo: "" };
type Feedback =
  | { kind: "success"; message: string }
  | { kind: "error"; message: string; fields?: Record<string, string> };

const saveError = "거래를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.";

// Keep the server-rendered form disabled until React can handle submissions.
const subscribeToHydration = () => () => {};

export function TransactionForm() {
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [values, setValues] = useState(initialValues);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const disabled = !hydrated || pending;

  function changeField(field: TransactionField, value: string) {
    setValues({ ...values, [field]: value });
    if (feedback?.kind === "success") setFeedback(null);
    if (feedback?.kind === "error" && feedback.fields?.[field]) {
      const fields = { ...feedback.fields };
      delete fields[field];
      setFeedback({ ...feedback, fields });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || submitting.current) return;

    const payload = {
      ...values,
      amount: parseTransactionAmount(values.amount),
      memo: values.memo.trim(),
    };
    const validation = validateTransaction(payload);
    if (!validation.ok) {
      setFeedback({ kind: "error", message: "입력 내용을 확인해 주세요.", fields: validation.fields });
      return;
    }

    submitting.current = true;
    setPending(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.status === 201) {
        setValues(current => ({ ...current, amount: "", memo: "" }));
        setFeedback({ kind: "success", message: "거래를 저장했습니다." });
        return;
      }

      const body = await response.json();
      setFeedback({
        kind: "error",
        message: typeof body?.error?.message === "string" ? body.error.message : saveError,
        fields: body?.error?.fields,
      });
    } catch {
      setFeedback({ kind: "error", message: saveError });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="transaction-title" className="rounded-2xl border border-panel-border bg-panel-surface p-5 sm:p-8">
      <h2 id="transaction-title" className="text-xl font-bold">거래 입력</h2>
      {!hydrated && (
        <p className="mt-3 text-sm text-brand-text-muted">거래를 저장하려면 JavaScript가 필요합니다.</p>
      )}
      <form method="post" noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
        <TransactionFields
          values={values}
          errors={feedback?.kind === "error" ? feedback.fields : undefined}
          disabled={disabled}
          onChange={changeField}
        />

        <div role="status" className="text-sm font-medium text-income-text">
          {pending ? "거래를 저장하고 있습니다." : feedback?.kind === "success" ? feedback.message : null}
        </div>
        {feedback?.kind === "error" && (
          <p role="alert" className="text-sm font-medium text-expense-text">{feedback.fields?._form ?? feedback.message}</p>
        )}
        <button type="submit" disabled={disabled} className="w-full rounded-lg bg-brand-accent px-5 py-2.5 font-semibold text-brand-action hover:bg-brand-highlight disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
          {pending ? "저장 중…" : "거래 저장"}
        </button>
      </form>
    </section>
  );
}
