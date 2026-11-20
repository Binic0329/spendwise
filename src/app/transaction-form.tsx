"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Category, TransactionType } from "../generated/prisma/enums";
import { validateTransaction } from "../lib/transactions/validation";

const typeLabels = { INCOME: "수입", EXPENSE: "지출" } satisfies Record<TransactionType, string>;
const categoryLabels = {
  FOOD: "식비",
  TRANSPORT: "교통",
  HOUSING: "주거",
  SHOPPING: "쇼핑",
  HEALTH: "건강",
  LEISURE: "여가",
  SALARY: "급여",
  OTHER: "기타",
} satisfies Record<Category, string>;

const initialValues = { amount: "", type: "", date: "", category: "", memo: "" };
type Field = keyof typeof initialValues;
type Feedback =
  | { kind: "success"; message: string }
  | { kind: "error"; message: string; fields?: Record<string, string> };

const inputClass = "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 aria-invalid:border-red-600";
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

  function fieldError(field: Field) {
    return feedback?.kind === "error" ? feedback.fields?.[field] : undefined;
  }

  function inputProps(field: Field) {
    const error = fieldError(field);
    const description = [field === "memo" ? "memo-hint" : "", error ? `${field}-error` : ""].filter(Boolean).join(" ");
    return {
      id: field,
      name: field,
      className: inputClass,
      value: values[field],
      "aria-invalid": error ? true : undefined,
      "aria-describedby": description || undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setValues({ ...values, [field]: event.target.value });
        if (feedback?.kind === "success") setFeedback(null);
        if (error && feedback?.kind === "error") {
          const fields = { ...feedback.fields };
          delete fields[field];
          setFeedback({ ...feedback, fields });
        }
      },
    };
  }

  function renderError(field: Field) {
    const error = fieldError(field);
    return error && <p id={`${field}-error`} className="mt-1 text-sm text-red-700">{error}</p>;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || submitting.current) return;

    const amount = values.amount.trim();
    const payload = {
      ...values,
      amount: /^\d+$/.test(amount) ? Number(amount) : null,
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
    <section aria-labelledby="transaction-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
      <h2 id="transaction-title" className="text-xl font-bold">거래 입력</h2>
      {!hydrated && (
        <p className="mt-3 text-sm text-slate-600">거래를 저장하려면 JavaScript가 필요합니다.</p>
      )}
      <form method="post" noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
        <fieldset disabled={disabled} className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="amount" className="font-medium">금액 (원)</label>
            <input {...inputProps("amount")} inputMode="numeric" required />
            {renderError("amount")}
          </div>
          <div>
            <label htmlFor="type" className="font-medium">유형</label>
            <select {...inputProps("type")} required>
              <option value="">선택해 주세요</option>
              {Object.values(TransactionType).map(type => <option key={type} value={type}>{typeLabels[type]}</option>)}
            </select>
            {renderError("type")}
          </div>
          <div>
            <label htmlFor="date" className="font-medium">거래일</label>
            <input {...inputProps("date")} type="date" required />
            {renderError("date")}
          </div>
          <div>
            <label htmlFor="category" className="font-medium">카테고리</label>
            <select {...inputProps("category")} required>
              <option value="">선택해 주세요</option>
              {Object.values(Category).map(category => <option key={category} value={category}>{categoryLabels[category]}</option>)}
            </select>
            {renderError("category")}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="memo" className="font-medium">메모 (선택)</label>
            <textarea {...inputProps("memo")} rows={3} />
            <p id="memo-hint" className="mt-1 text-sm text-slate-600">앞뒤 공백을 제외하고 최대 500자까지 입력할 수 있습니다.</p>
            {renderError("memo")}
          </div>
        </fieldset>

        <div role="status" className="text-sm font-medium text-emerald-800">
          {pending ? "거래를 저장하고 있습니다." : feedback?.kind === "success" ? feedback.message : null}
        </div>
        {feedback?.kind === "error" && (
          <p role="alert" className="text-sm font-medium text-red-700">{feedback.fields?._form ?? feedback.message}</p>
        )}
        <button type="submit" disabled={disabled} className="w-full rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
          {pending ? "저장 중…" : "거래 저장"}
        </button>
      </form>
    </section>
  );
}
