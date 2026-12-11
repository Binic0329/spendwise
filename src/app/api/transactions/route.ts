import { getSession } from "../../../lib/auth";
import { getDatabaseClient } from "../../../lib/db";
import { createTransactionHandler } from "../../../lib/transactions/handler";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getSession(request.headers);
  if (!session) {
    return Response.json(
      { error: { code: "AUTHENTICATION_REQUIRED", message: "로그인 후 다시 시도해 주세요." } },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const save = createTransactionHandler(data =>
    getDatabaseClient().transaction.create({ data: { ...data, ownerId: session.user.id } }),
  );
  return save(request);
}
