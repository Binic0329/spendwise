import { config } from "dotenv";
import pg from "pg";
import { provisionPilotAccounts } from "./pilot-accounts.mjs";

config({ quiet: true });

const accounts = Array.from({ length: 4 }, (_, index) => {
  const number = index + 1;
  return {
    username: `tester-0${number}`,
    password: process.env[`SPENDWISE_PILOT_PASSWORD_${number}`],
  };
});
accounts.push({ username: "pilot-operator", password: process.env.SPENDWISE_PILOT_OPERATOR_PASSWORD });

if (!process.env.DATABASE_URL ||
    accounts.some(({ password }) => !password || password.length < 12 || password.length > 128) ||
    new Set(accounts.map(({ password }) => password)).size !== accounts.length) {
  console.error("DATABASE_URL을 설정하고 SPENDWISE_PILOT_PASSWORD_1~4와 SPENDWISE_PILOT_OPERATOR_PASSWORD에 서로 다른 12~128자의 비밀번호를 입력해 주세요.");
  process.exitCode = 1;
} else {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
  try {
    await db.connect();
    const created = await provisionPilotAccounts(db, accounts);
    console.log(`새 계정 ${created}개에 샘플 거래를 준비했습니다.`);
  } catch {
    console.error("파일럿 계정을 준비하지 못했습니다. 대상 DB 연결과 마이그레이션 상태를 확인해 주세요.");
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}
