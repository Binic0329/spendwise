import type { ChangeEvent } from "react";
import { TransactionType } from "../generated/prisma/enums";
import { categoryLabels, typeLabels } from "../lib/transactions/labels";
import { countMemoCharacters, MAX_MEMO_LENGTH, parseTransactionAmount } from "../lib/transactions/validation";
import { CategorySelect } from "./category-select";
import { categoryOptionsFor, MAX_DATE_INPUT, type TransactionField, type TransactionFormValues } from "./transaction-form-rules";

export { applyFieldChange, type TransactionField, type TransactionFormValues } from "./transaction-form-rules";

const inputClass = "control mt-1.5 block w-full";
const won = new Intl.NumberFormat("ko-KR");

export function TransactionFields({ values, errors, disabled, onChange, variant = "default", savedCategory }: {
  variant?: "default" | "entry";
  /** The category stored on the transaction being edited, kept in the list even if it no longer fits. */
  savedCategory?: string;
  values: TransactionFormValues;
  errors?: Record<string, string>;
  disabled: boolean;
  onChange: (field: TransactionField, value: string) => void;
}) {
  const amount = parseTransactionAmount(values.amount);
  const isEntry = variant === "entry";
  const memoLength = isEntry ? countMemoCharacters(values.memo) : 0;
  const showAmount = isEntry && amount !== null && Number.isSafeInteger(amount) && !errors?.amount;
  const categoryOptions = categoryOptionsFor(values.type, savedCategory);

  function inputProps(field: TransactionField) {
    const error = errors?.[field];
    const description = [
      field === "memo" ? "memo-hint" : "",
      field === "memo" && isEntry ? "memo-count" : "",
      field === "amount" && showAmount ? "amount-preview" : "",
      error ? `${field}-error` : "",
    ].filter(Boolean).join(" ");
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
        {isEntry && (
          <div className="mt-1.5 min-h-5">
            {showAmount && (
              <p id="amount-preview" className="text-sm font-semibold tabular-nums text-accent">
                {won.format(amount)}원
              </p>
            )}
            {renderError("amount")}
          </div>
        )}
        {!isEntry && renderError("amount")}
      </div>
      {isEntry ? (
        <fieldset className="min-w-0" data-invalid={errors?.type ? true : undefined}>
          <legend className="text-sm font-semibold text-secondary">유형</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {Object.values(TransactionType).map(type => (
              <label key={type} className="transaction-type-choice min-w-0" data-type={type}>
                <input
                  type="radio"
                  name="type"
                  value={type}
                  checked={values.type === type}
                  onChange={event => onChange("type", event.target.value)}
                  aria-describedby={errors?.type ? "type-error" : undefined}
                  className="transaction-type-input"
                  required
                />
                <span className="transaction-type-card">
                  <span className="relative font-semibold">
                    <span className="transaction-type-check" aria-hidden="true" />
                    {typeLabels[type]}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {renderError("type")}
        </fieldset>
      ) : (
        <div>
          <label htmlFor="type" className="text-sm font-semibold text-secondary">유형</label>
          <select {...inputProps("type")} required>
            <option value="">선택해 주세요</option>
            {Object.values(TransactionType).map(type => <option key={type} value={type}>{typeLabels[type]}</option>)}
          </select>
          {renderError("type")}
        </div>
      )}
      <div>
        <label htmlFor="date" className="text-sm font-semibold text-secondary">거래일</label>
        <input {...inputProps("date")} type="date" max={MAX_DATE_INPUT} required />
        {renderError("date")}
      </div>
      <div>
        <label id="category-label" htmlFor="category" className="text-sm font-semibold text-secondary">카테고리</label>
        {isEntry ? (
          <CategorySelect
            options={categoryOptions}
            value={values.category}
            disabled={disabled}
            invalid={Boolean(errors?.category)}
            onChange={category => onChange("category", category)}
          />
        ) : (
          <select {...inputProps("category")} required>
            <option value="">선택해 주세요</option>
            {categoryOptions.map(category => <option key={category} value={category}>{categoryLabels[category]}</option>)}
          </select>
        )}
        {renderError("category")}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="memo" className="text-sm font-semibold text-secondary">메모 (선택)</label>
        {isEntry ? (
          <div className="control memo-entry mt-1.5">
            <textarea
              {...inputProps("memo")}
              className="block w-full resize-y rounded-t-lg bg-transparent px-3 pt-2 pb-0.5"
              rows={3}
            />
            <p
              id="memo-count"
              className={`px-3 pt-0.5 pb-2 text-right text-xs font-semibold tabular-nums ${memoLength > MAX_MEMO_LENGTH ? "text-danger" : "text-muted"}`}
            >
              {memoLength}/{MAX_MEMO_LENGTH}
            </p>
          </div>
        ) : (
          <textarea {...inputProps("memo")} rows={3} />
        )}
        <p id="memo-hint" className="mt-1.5 text-sm leading-relaxed text-muted">
          앞뒤 공백을 제외하고 최대 {MAX_MEMO_LENGTH}자까지 입력할 수 있습니다.
        </p>
        {renderError("memo")}
      </div>
    </fieldset>
  );
}
