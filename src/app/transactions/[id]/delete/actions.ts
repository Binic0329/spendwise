"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "../../../../generated/prisma/client";
import { queueTransactionNotice } from "../../transaction-notice.server";
import { requirePilotUser } from "../../../../lib/pilot-session";
import { getDatabaseClient } from "../../../../lib/db";
import { isTransactionId } from "../../../../lib/transactions/id";
import { getMonthRange } from "../../../../lib/transactions/monthly";

export type DeleteFeedback = { message: string } | null;

export async function deleteTransaction(
  id: string,
  month: string,
  _previous: DeleteFeedback,
  form: FormData,
): Promise<DeleteFeedback> {
  const { id: ownerId } = await requirePilotUser();
  if (form.get("confirm") !== "delete") return { message: "삭제를 확인해 주세요." };
  if (!isTransactionId(id)) return { message: "삭제할 거래를 찾을 수 없습니다." };

  try {
    await getDatabaseClient().transaction.delete({ where: { id, ownerId }, select: { id: true } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { message: "삭제할 거래를 찾을 수 없습니다." };
    }
    return { message: "거래를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  const returnMonth = getMonthRange(month) ? month : "";
  await queueTransactionNotice("deleted", returnMonth);
  redirect(returnMonth ? `/transactions?month=${returnMonth}` : "/transactions");
}
