"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { parseTransactionAmount, validateTransaction } from "../lib/transactions/validation";
import { TransactionFields, type TransactionField } from "./transaction-fields";
import { TransactionStatus } from "./transaction-status";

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
    <section aria-labelledby="transaction-title" className="panel panel-pad motion-entry motion-step-1">
      {!hydrated && (
        <p className="feedback feedback-warning mb-4">거래를 저장하려면 JavaScript가 필요합니다.</p>
      )}
      <form method="post" noValidate onSubmit={handleSubmit} className="space-y-5">
        <TransactionFields
          variant="entry"
          values={values}
          errors={feedback?.kind === "error" ? feedback.fields : undefined}
          disabled={disabled}
          onChange={changeField}
        />

        {feedback?.kind === "error" && (
          <p role="alert" className="feedback feedback-danger motion-reveal">{feedback.fields?._form ?? feedback.message}</p>
        )}
        <button type="submit" disabled={disabled} className="button button-primary w-full sm:w-auto">
          {pending ? "저장 중…" : "거래 저장"}
        </button>
        <TransactionStatus
          pending={pending ? "거래를 저장하고 있습니다." : undefined}
          success={feedback?.kind === "success" ? feedback.message : undefined}
        />
      </form>
    </section>
  );
}
