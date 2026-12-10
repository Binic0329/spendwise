import { cookies } from "next/headers";

export const transactionNoticeCookie = "spendwise_transaction_notice";

export async function queueTransactionNotice(kind: "edited" | "deleted", month: string) {
  const store = await cookies();
  store.set(transactionNoticeCookie, `${kind}.${month}`, {
    path: "/transactions",
    maxAge: 45,
    sameSite: "lax",
  });
}
