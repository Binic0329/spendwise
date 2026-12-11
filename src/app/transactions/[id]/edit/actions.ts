"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "../../../../generated/prisma/client";
import { queueTransactionNotice } from "../../transaction-notice.server";
import { requirePilotUser } from "../../../../lib/pilot-session";
import { getDatabaseClient } from "../../../../lib/db";
import { isTransactionId } from "../../../../lib/transactions/id";
import { parseTransactionAmount, validateTransaction } from "../../../../lib/transactions/validation";

export type EditFeedback = {
  message: string;
  fields?: Record<string, string>;
} | null;

export async function saveTransactionEdit(
  id: string,
  _previous: EditFeedback,
  form: FormData,
): Promise<EditFeedback> {
  const { id: ownerId } = await requirePilotUser();
  if (!isTransactionId(id)) return { message: "수정할 거래를 찾을 수 없습니다." };

  const result = validateTransaction({
    amount: parseTransactionAmount(form.get("amount")),
    type: form.get("type"),
    date: form.get("date"),
    category: form.get("category"),
    memo: form.get("memo"),
  });
  if (!result.ok) return { message: "입력 내용을 확인해 주세요.", fields: result.fields };

  try {
    await getDatabaseClient().transaction.update({
      where: { id, ownerId },
      data: result.data,
      select: { id: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { message: "수정할 거래를 찾을 수 없습니다." };
    }
    return { message: "거래를 수정하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  const month = result.data.date.toISOString().slice(0, 7);
  await queueTransactionNotice("edited", month);
  redirect(`/transactions?month=${month}`);
}
