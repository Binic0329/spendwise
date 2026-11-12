import { describe, expect, it } from "vitest";
import { validateTransaction } from "./validation";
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
});
