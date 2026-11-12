import { getDatabaseClient } from "../../../lib/db";
import { createTransactionHandler } from "../../../lib/transactions/handler";

export const runtime = "nodejs";
export const POST = createTransactionHandler(async data => {
  return getDatabaseClient().transaction.create({ data });
});
