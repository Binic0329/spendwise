import { cookies } from "next/headers";
import {
  formatTransactionNotice,
  transactionNoticeCookie,
  transactionNoticeMaxAge,
  type TransactionNoticeKind,
} from "./transaction-notice-cookie";

export { transactionNoticeCookie };

export async function queueTransactionNotice(kind: TransactionNoticeKind, month: string, movedTo?: string) {
  const store = await cookies();
  store.set(transactionNoticeCookie, formatTransactionNotice(kind, month, movedTo), {
    path: "/transactions",
    maxAge: transactionNoticeMaxAge,
    sameSite: "lax",
  });
}
