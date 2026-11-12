import { describe, expect, it, vi } from "vitest";
import { createTransactionHandler } from "./handler";
const input = { type: "EXPENSE", amount: 12000, date: "2026-11-01", category: "FOOD", memo: " 점심 " };
function request(body: string, contentType = "application/json") {
  return new Request("http://localhost/api/transactions", { method: "POST", headers: { "Content-Type": contentType }, body });
}
describe("transaction HTTP contract", () => {
  it("returns 201 with explicit public fields and a calendar date", async () => {
    const save = vi.fn(async data => ({ ...data, id: "test-id", createdAt: new Date("2026-11-12T00:00:00Z"), internal: "hidden" }));
    const response = await createTransactionHandler(save)(request(JSON.stringify(input)));
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ data: { ...input, memo: "점심", id: "test-id", createdAt: "2026-11-12T00:00:00.000Z" } });
  });
  it.each([
    ["{", "application/json", 400, "INVALID_JSON"],
    [JSON.stringify({ ...input, amount: 0 }), "application/json", 400, "VALIDATION_ERROR"],
    [JSON.stringify(input), "text/plain", 415, "UNSUPPORTED_MEDIA_TYPE"],
    [JSON.stringify({ ...input, memo: "x".repeat(17000) }), "application/json", 413, "PAYLOAD_TOO_LARGE"],
  ])("rejects bad requests before saving (%#)", async (body, type, status, code) => {
    const save = vi.fn();
    const response = await createTransactionHandler(save)(request(body, type));
    expect(response.status).toBe(status);
    expect((await response.json()).error.code).toBe(code);
    expect(save).not.toHaveBeenCalled();
  });
  it("returns only a generic error when storage leaks sensitive details", async () => {
    const response = await createTransactionHandler(async () => { throw new Error("postgresql://secret:password@internal/db stack trace"); })(request(JSON.stringify(input)));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: { code: "INTERNAL_ERROR", message: "거래를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요." } });
  });
  it("enforces actual streamed byte length without content-length", async () => {
    const save = vi.fn();
    const stream = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(16385)); controller.close(); } });
    const init = { method: "POST", headers: { "Content-Type": "application/json" }, body: stream, duplex: "half" };
    const response = await createTransactionHandler(save)(new Request("http://localhost/api/transactions", init));
    expect(response.status).toBe(413);
    expect(save).not.toHaveBeenCalled();
  });
});
