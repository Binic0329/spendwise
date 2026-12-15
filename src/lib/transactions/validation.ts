import { Category, TransactionType } from "../../generated/prisma/enums";

export const MAX_MEMO_LENGTH = 500;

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

export function parseTransactionAmount(value: unknown) {
  const amount = typeof value === "string" ? value.trim() : "";
  return /^\d+$/.test(amount) ? Number(amount) : null;
}

export function validateTransaction(value: unknown): Result {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, fields: { _form: "거래 정보를 JSON 객체로 입력해 주세요." } };
  }
  const body = value as Record<string, unknown>;
  const fields: Record<string, string> = {};
  const allowed = ["type", "amount", "date", "category", "memo"];
  if (Object.keys(body).some(key => !allowed.includes(key))) fields._form = "허용되지 않은 입력 항목이 있습니다.";
  if (!Object.values(TransactionType).includes(body.type as TransactionType)) fields.type = "수입 또는 지출 유형을 선택해 주세요.";
  if (typeof body.amount !== "number" || !Number.isInteger(body.amount) || body.amount < 1 || body.amount > 2147483647) fields.amount = "금액은 1~2,147,483,647 사이의 정수여야 합니다.";
  let date: Date | undefined;
  if (typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date) && !body.date.startsWith("0000")) {
    const candidate = new Date(`${body.date}T00:00:00.000Z`);
    if (Number.isFinite(candidate.getTime()) && candidate.toISOString().slice(0, 10) === body.date) date = candidate;
  }
  if (!date) fields.date = "거래일은 실제 존재하는 YYYY-MM-DD 날짜여야 합니다.";
  if (!Object.values(Category).includes(body.category as Category)) fields.category = "정해진 카테고리를 선택해 주세요.";
  let memo: string | null = null;
  if (body.memo !== undefined && body.memo !== null) {
    if (typeof body.memo !== "string") fields.memo = "메모는 문자열이어야 합니다.";
    else {
      memo = body.memo.trim() || null;
      if (countMemoCharacters(body.memo) > MAX_MEMO_LENGTH) fields.memo = `메모는 최대 ${MAX_MEMO_LENGTH}자까지 입력할 수 있습니다.`;
    }
  }
  if (!date || Object.keys(fields).length) return { ok: false, fields };
  return { ok: true, data: { type: body.type as TransactionType, amount: body.amount as number, date, category: body.category as Category, memo } };
}
