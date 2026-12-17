import type { PrismaClient } from "../../generated/prisma/client";

export function getMonthRange(month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month.startsWith("0000")) return null;

  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start);
  // PostgreSQL DATE stores a calendar day, so the last day can be inclusive.
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return { start, end };
}

export function currentMonthInKorea(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const year = parts.find(part => part.type === "year")?.value;
  const month = parts.find(part => part.type === "month")?.value;
  return `${year}-${month}`;
}

export function todayInKorea(now = new Date()) {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export async function listMonthlyTransactions(
  db: Pick<PrismaClient, "transaction">,
  range: NonNullable<ReturnType<typeof getMonthRange>>,
  ownerId: string,
) {
  const rows = await db.transaction.findMany({
    where: { ownerId, date: { gte: range.start, lte: range.end } },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    select: { id: true, date: true, amount: true, type: true, category: true, memo: true },
  });
  return rows.map(row => ({ ...row, date: row.date.toISOString().slice(0, 10) }));
}
