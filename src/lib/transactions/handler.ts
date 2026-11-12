import { validateTransaction, type CreateTransactionInput } from "./validation";

export type SavedTransaction = CreateTransactionInput & { id: string; createdAt: Date };
type SaveTransaction = (data: CreateTransactionInput) => Promise<SavedTransaction>;
const MAX_BODY_BYTES = 16 * 1024;

function error(status: number, code: string, message: string, fields?: Record<string, string>) {
  return Response.json({ error: { code, message, ...(fields ? { fields } : {}) } }, { status, headers: { "Cache-Control": "no-store" } });
}

export function createTransactionHandler(save: SaveTransaction) {
  return async function POST(request: Request): Promise<Response> {
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      return error(415, "UNSUPPORTED_MEDIA_TYPE", "Content-Type을 application/json으로 지정해 주세요.");
    }
    let value: unknown;
    try {
      const reader = request.body?.getReader();
      if (!reader) return error(400, "INVALID_JSON", "올바른 JSON 본문을 입력해 주세요.");
      const chunks: Uint8Array[] = [];
      let length = 0;
      try {
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          length += chunk.value.byteLength;
          if (length > MAX_BODY_BYTES) {
            await reader.cancel();
            return error(413, "PAYLOAD_TOO_LARGE", "요청 본문은 16 KiB 이하여야 합니다.");
          }
          chunks.push(chunk.value);
        }
      } finally { reader.releaseLock(); }
      const bytes = new Uint8Array(length);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch {
      return error(400, "INVALID_JSON", "올바른 JSON 본문을 입력해 주세요.");
    }
    const result = validateTransaction(value);
    if (!result.ok) return error(400, "VALIDATION_ERROR", "입력 내용을 확인해 주세요.", result.fields);
    try {
      const saved = await save(result.data);
      return Response.json({ data: {
        id: saved.id, type: saved.type, amount: saved.amount,
        date: saved.date.toISOString().slice(0, 10), category: saved.category,
        memo: saved.memo, createdAt: saved.createdAt.toISOString(),
      } }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch {
      // Never return or log raw adapter errors, input values, or connection details.
      return error(500, "INTERNAL_ERROR", "거래를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }
  };
}
