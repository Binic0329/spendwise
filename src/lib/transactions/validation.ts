import { Category, TransactionType } from "../../generated/prisma/enums";
import { isCategoryAllowed, typeLabels } from "./labels";

export const MAX_MEMO_LENGTH = 500;
export const MAX_AMOUNT = 2147483647;

export function countMemoCharacters(memo: string) {
  return Array.from(memo.trim()).length;
}

export type CreateTransactionInput = {
  type: TransactionType;
  amount: number;
  date: Date;
  category: Category;
  memo: string | null;
};

type Result = { ok: true; data: CreateTransactionInput } | { ok: false; fields: Record<string, string> };

export const amountMessages = {
  blank: "금액을 입력해 주세요.",
  notNumber: "금액은 숫자로만 입력해 주세요.",
  decimal: "금액은 소수점 없이 원 단위로 입력해 주세요.",
  tooSmall: "금액은 1원 이상으로 입력해 주세요.",
  tooLarge: "금액은 2,147,483,647원까지 입력할 수 있습니다.",
} as const;

export const dateMessages = {
  blank: "거래일을 선택해 주세요.",
  longYear: "연도는 네 자리로 입력해 주세요.",
  invalid: "올바른 날짜를 입력해 주세요. 예: 2026-12-17",
} as const;

export function parseTransactionAmount(value: unknown) {
  const amount = typeof value === "string" ? value.trim() : "";
  return /^\d+$/.test(amount) ? Number(amount) : null;
}

function rangeMessage(amount: number) {
  if (amount < 1) return amountMessages.tooSmall;
  if (amount > MAX_AMOUNT) return amountMessages.tooLarge;
}

/** Explains what is wrong with an amount typed into a form, or returns undefined when it is valid. */
export function describeAmountInput(value: unknown) {
  const amount = typeof value === "string" ? value.trim() : "";
  if (!amount) return amountMessages.blank;
  if (/^-\d+$/.test(amount)) return amountMessages.tooSmall;
  if (/^-?\d+[.]\d*$/.test(amount)) return amountMessages.decimal;
  if (!/^\d+$/.test(amount)) return amountMessages.notNumber;
  return rangeMessage(Number(amount));
}

function describeAmountValue(value: unknown) {
  if (value === undefined || value === null || value === "") return amountMessages.blank;
  if (typeof value !== "number" || !Number.isFinite(value)) return amountMessages.notNumber;
  if (!Number.isInteger(value)) return amountMessages.decimal;
  return rangeMessage(value);
}

function parseDate(value: unknown): { date: Date } | { error: string } {
  if (value === undefined || value === null || value === "") return { error: dateMessages.blank };
  if (typeof value === "string" && /^\d{5,}-\d{2}-\d{2}$/.test(value)) return { error: dateMessages.longYear };
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith("0000")) {
    const candidate = new Date(`${value}T00:00:00.000Z`);
    if (Number.isFinite(candidate.getTime()) && candidate.toISOString().slice(0, 10) === value) return { date: candidate };
  }
  return { error: dateMessages.invalid };
}

export function validateTransaction(value: unknown): Result {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, fields: { _form: "거래 정보를 JSON 객체로 입력해 주세요." } };
  }
  const body = value as Record<string, unknown>;
  const fields: Record<string, string> = {};
  const allowed = ["type", "amount", "date", "category", "memo"];
  if (Object.keys(body).some(key => !allowed.includes(key))) fields._form = "허용되지 않은 입력 항목이 있습니다.";
  const type = Object.values(TransactionType).includes(body.type as TransactionType) ? body.type as TransactionType : undefined;
  if (!type) fields.type = "수입 또는 지출을 선택해 주세요.";
  const amountError = describeAmountValue(body.amount);
  if (amountError) fields.amount = amountError;
  const parsedDate = parseDate(body.date);
  if ("error" in parsedDate) fields.date = parsedDate.error;
  const category = Object.values(Category).includes(body.category as Category) ? body.category as Category : undefined;
  if (!category) fields.category = "카테고리를 선택해 주세요.";
  else if (type && !isCategoryAllowed(type, category)) {
    fields.category = `${typeLabels[type]}에는 쓸 수 없는 카테고리입니다. ${typeLabels[type]} 카테고리 중에서 선택해 주세요.`;
  }
  let memo: string | null = null;
  if (body.memo !== undefined && body.memo !== null) {
    if (typeof body.memo !== "string") fields.memo = "메모는 글자로 입력해 주세요.";
    else {
      memo = body.memo.trim() || null;
      if (countMemoCharacters(body.memo) > MAX_MEMO_LENGTH) fields.memo = `메모는 최대 ${MAX_MEMO_LENGTH}자까지 입력할 수 있습니다.`;
    }
  }
  if (!("date" in parsedDate) || !type || !category || Object.keys(fields).length) return { ok: false, fields };
  return { ok: true, data: { type, amount: body.amount as number, date: parsedDate.date, category, memo } };
}

/**
 * Validates the raw strings of the entry and edit forms. The amount is typed as text,
 * so its message can tell a blank field from letters or an out-of-range number.
 */
export function validateTransactionForm(values: Record<"amount" | "type" | "date" | "category" | "memo", unknown>): Result {
  const result = validateTransaction({ ...values, amount: parseTransactionAmount(values.amount) });
  if (result.ok) return result;
  const fields = { ...result.fields };
  const amountError = describeAmountInput(values.amount);
  if (amountError) fields.amount = amountError;
  return { ok: false, fields };
}
