import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";

export async function createPilotAccount(db, { username, password }) {
  const id = randomUUID();
  const passwordHash = await hashPassword(password);
  const user = await db.query(
    `INSERT INTO "User" (id, name, email, username, "displayUsername", "updatedAt")
     VALUES ($1, $2, $3, $2, $2, CURRENT_TIMESTAMP)
     ON CONFLICT (username) DO NOTHING RETURNING id`,
    [id, username, `${username}@spendwise.invalid`],
  );
  if (!user.rowCount) return null;

  await db.query(
    `INSERT INTO "Account" (id, "accountId", "providerId", "userId", password, "updatedAt")
     VALUES ($1, $2, 'credential', $2, $3, CURRENT_TIMESTAMP)`,
    [randomUUID(), id, passwordHash],
  );
  return id;
}

export async function provisionPilotAccounts(db, accounts) {
  const { rows: [clock] } = await db.query(`
    SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul')::date::text AS today,
      (date_trunc('month', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul')::date - 1)::text AS previous,
      ((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul')::date - 10)::text AS recent
  `);
  const sample = [
    [clock.today, "INCOME", 200000, "SALARY", "샘플 수입"],
    [clock.today, "EXPENSE", 28000, "FOOD", "샘플 식비"],
    [clock.today, "EXPENSE", 12000, "TRANSPORT", "샘플 교통비"],
    [clock.recent, "EXPENSE", 17000, "LEISURE", "샘플 여가비"],
    [clock.previous, "INCOME", 180000, "SALARY", "지난달 샘플 수입"],
    [clock.previous, "EXPENSE", 23000, "SHOPPING", "지난달 샘플 쇼핑"],
  ];

  let created = 0;
  await db.query("BEGIN");
  try {
    for (const account of accounts) {
      const ownerId = await createPilotAccount(db, account);
      if (!ownerId) continue;
      for (const [date, type, amount, category, memo] of sample) {
        await db.query(
          `INSERT INTO "Transaction" (id, date, type, amount, category, memo, "ownerId")
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [randomUUID(), date, type, amount, category, memo, ownerId],
        );
      }
      created += 1;
    }
    await db.query("COMMIT");
    return created;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}
