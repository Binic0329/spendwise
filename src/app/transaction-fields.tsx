import type { ChangeEvent } from "react";
import { Category, TransactionType } from "../generated/prisma/enums";
import { categoryLabels, typeLabels } from "../lib/transactions/labels";

export type TransactionFormValues = Record<"amount" | "type" | "date" | "category" | "memo", string>;
export type TransactionField = keyof TransactionFormValues;

const inputClass = "control mt-1.5 block w-full";

export function TransactionFields({ values, errors, disabled, onChange }: {
  values: TransactionFormValues;
  errors?: Record<string, string>;
  disabled: boolean;
  onChange: (field: TransactionField, value: string) => void;
}) {
  function inputProps(field: TransactionField) {
    const error = errors?.[field];
    const description = [field === "memo" ? "memo-hint" : "", error ? `${field}-error` : ""].filter(Boolean).join(" ");
    return {
      id: field,
      name: field,
      className: inputClass,
      value: values[field],
      "aria-invalid": error ? true : undefined,
      "aria-describedby": description || undefined,
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
        onChange(field, event.target.value),
    };
  }

  function renderError(field: TransactionField) {
    const error = errors?.[field];
    return error && <p id={`${field}-error`} className="mt-1.5 text-sm text-danger">{error}</p>;
  }

  return (
    <fieldset disabled={disabled} className="grid min-w-0 gap-5 sm:grid-cols-2">
      <div>
        <label htmlFor="amount" className="text-sm font-semibold text-secondary">금액 (원)</label>
        <input {...inputProps("amount")} inputMode="numeric" required />
        {renderError("amount")}
      </div>
      <div>
        <label htmlFor="type" className="text-sm font-semibold text-secondary">유형</label>
        <select {...inputProps("type")} required>
          <option value="">선택해 주세요</option>
          {Object.values(TransactionType).map(type => <option key={type} value={type}>{typeLabels[type]}</option>)}
        </select>
        {renderError("type")}
      </div>
      <div>
        <label htmlFor="date" className="text-sm font-semibold text-secondary">거래일</label>
        <input {...inputProps("date")} type="date" required />
        {renderError("date")}
      </div>
      <div>
        <label htmlFor="category" className="text-sm font-semibold text-secondary">카테고리</label>
        <select {...inputProps("category")} required>
          <option value="">선택해 주세요</option>
          {Object.values(Category).map(category => <option key={category} value={category}>{categoryLabels[category]}</option>)}
        </select>
        {renderError("category")}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="memo" className="text-sm font-semibold text-secondary">메모 (선택)</label>
        <textarea {...inputProps("memo")} rows={3} />
        <p id="memo-hint" className="mt-1.5 text-sm leading-relaxed text-muted">앞뒤 공백을 제외하고 최대 500자까지 입력할 수 있습니다.</p>
        {renderError("memo")}
      </div>
    </fieldset>
  );
}
