import { describe, expect, it } from "vitest";
import { amountMessages, dateMessages, describeAmountInput, validateTransaction, validateTransactionForm } from "./validation";
const valid = { type: "EXPENSE", amount: 12000, date: "2026-11-01", category: "FOOD" };
describe("transaction validation", () => {
  it.each([null, [], 3, "text"])("rejects a non-object body (%#)", value => {
    expect(validateTransaction(value).ok).toBe(false);
  });
  it.each([0, -1, 1.5, "12000", null, 2147483648, NaN, Infinity])("rejects invalid amount (%#)", amount => {
    expect(validateTransaction({ ...valid, amount })).toMatchObject({ ok: false, fields: { amount: expect.any(String) } });
  });
  it.each(["2026-02-29", "2026-04-31", "0000-01-01", "2026-13-01", "2026-11-01T00:00:00Z", "2026-1-1", null])("rejects invalid calendar date (%#)", date => {
    expect(validateTransaction({ ...valid, date }).ok).toBe(false);
  });
  it.each(["2024-02-29", "0001-01-01", "9999-12-31"])("preserves valid calendar date %s", date => {
    const result = validateTransaction({ ...valid, date });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.date.toISOString().slice(0, 10)).toBe(date);
  });
  it.each([undefined, null, "", "  \n "])("normalizes missing or blank memo (%#)", memo => {
    expect(validateTransaction({ ...valid, memo })).toMatchObject({ ok: true, data: { memo: null } });
  });
  it("trims memo and counts 500 Unicode code points", () => {
    expect(validateTransaction({ ...valid, amount: 2147483647, memo: ` ${"😀".repeat(500)} ` }).ok).toBe(true);
    expect(validateTransaction({ ...valid, memo: "가".repeat(501) }).ok).toBe(false);
    expect(validateTransaction({ ...valid, memo: 42 }).ok).toBe(false);
  });
  it.each([{ type: "OTHER" }, { category: "UNKNOWN" }, { id: "injected" }, { createdAt: "yesterday" }])("rejects unknown values and client-controlled fields (%#)", patch => {
    expect(validateTransaction({ ...valid, ...patch }).ok).toBe(false);
  });
  it("requires every required field", () => {
    for (const key of Object.keys(valid)) {
      const input: Record<string, unknown> = { ...valid };
      delete input[key];
      expect(validateTransaction(input).ok).toBe(false);
    }
  });
  it.each([
    [undefined, amountMessages.blank],
    ["", amountMessages.blank],
    ["12000", amountMessages.notNumber],
    [NaN, amountMessages.notNumber],
    [1.5, amountMessages.decimal],
    [0, amountMessages.tooSmall],
    [-1, amountMessages.tooSmall],
    [2147483648, amountMessages.tooLarge],
  ])("explains an invalid JSON amount in plain words (%#)", (amount, message) => {
    expect(validateTransaction({ ...valid, amount })).toMatchObject({ ok: false, fields: { amount: message } });
  });
  it.each([
    [undefined, dateMessages.blank],
    ["", dateMessages.blank],
    ["202612-12-17", dateMessages.longYear],
    ["2026-02-30", dateMessages.invalid],
    ["2026/12/17", dateMessages.invalid],
  ])("explains an invalid date in plain words (%#)", (date, message) => {
    expect(validateTransaction({ ...valid, date })).toMatchObject({ ok: false, fields: { date: message } });
  });
  it("uses no developer wording in field messages", () => {
    const result = validateTransaction({ type: "X", amount: "x", date: "x", category: "X", memo: 1 });
    expect(result.ok).toBe(false);
    if (!result.ok) for (const message of Object.values(result.fields)) expect(message).not.toMatch(/YYYY|정수|문자열/);
  });
  it.each([
    ["EXPENSE", "SALARY", "지출에는 쓸 수 없는 카테고리입니다. 지출 카테고리 중에서 선택해 주세요."],
    ["INCOME", "FOOD", "수입에는 쓸 수 없는 카테고리입니다. 수입 카테고리 중에서 선택해 주세요."],
  ])("rejects a %s transaction in category %s", (type, category, message) => {
    expect(validateTransaction({ ...valid, type, category })).toEqual({ ok: false, fields: { category: message } });
  });
  it.each([["INCOME", "SALARY"], ["INCOME", "OTHER"], ["EXPENSE", "FOOD"], ["EXPENSE", "OTHER"]])("accepts a %s transaction in category %s", (type, category) => {
    expect(validateTransaction({ ...valid, type, category }).ok).toBe(true);
  });
});

describe("form amount messages", () => {
  it.each([
    ["", amountMessages.blank],
    ["   ", amountMessages.blank],
    ["12abc", amountMessages.notNumber],
    ["1,000", amountMessages.notNumber],
    ["1000원", amountMessages.notNumber],
    ["12.5", amountMessages.decimal],
    ["0", amountMessages.tooSmall],
    ["-500", amountMessages.tooSmall],
    ["2147483648", amountMessages.tooLarge],
    ["2147483647", undefined],
    [" 12000 ", undefined],
  ])("describes %j", (input, message) => {
    expect(describeAmountInput(input)).toBe(message);
  });
  it("keeps the typed-amount message when the rest of the form is checked", () => {
    const form = { amount: "12abc", type: "EXPENSE", date: "2026-11-01", category: "FOOD", memo: "" };
    expect(validateTransactionForm(form)).toEqual({ ok: false, fields: { amount: amountMessages.notNumber } });
    expect(validateTransactionForm({ ...form, amount: "12000" })).toMatchObject({ ok: true, data: { amount: 12000, memo: null } });
    expect(validateTransactionForm({ ...form, amount: "", date: "", category: "" })).toEqual({
      ok: false,
      fields: { amount: amountMessages.blank, date: dateMessages.blank, category: "카테고리를 선택해 주세요." },
    });
  });
});
