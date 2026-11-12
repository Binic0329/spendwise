import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

// Local development only. Do not reuse these credentials outside the local containers.
const password = randomBytes(24).toString("hex");
try {
  writeFileSync(".env", [
    `POSTGRES_PASSWORD=${password}`,
    `DATABASE_URL=postgresql://spendwise:${password}@127.0.0.1:5432/spendwise`,
    `TEST_DATABASE_URL=postgresql://spendwise:${password}@127.0.0.1:5433/spendwise_test`,
    "",
  ].join("\n"), { flag: "wx", mode: 0o600 });
  console.log("Created local .env. Credentials are not printed. Never commit this file.");
} catch (error) {
  console.error(error.code === "EEXIST"
    ? ".env already exists; it was not changed. Review your local configuration."
    : "Could not create .env. Check directory permissions.");
  process.exit(1);
}
