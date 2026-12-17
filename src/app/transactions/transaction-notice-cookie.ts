// Shared by the server actions and the client entry form, so it must not import server-only modules.
export const transactionNoticeCookie = "spendwise_transaction_notice";
export const transactionNoticeMaxAge = 45;

export type TransactionNoticeKind = "created" | "edited" | "deleted";

/** `kind.listMonth[.movedMonth]`: the list that shows the notice, and the month the transaction moved to. */
export function formatTransactionNotice(kind: TransactionNoticeKind, month: string, movedTo?: string) {
  return [kind, month, movedTo && movedTo !== month ? movedTo : ""].filter(Boolean).join(".");
}
