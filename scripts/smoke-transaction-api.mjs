import { config } from "dotenv";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import pg from "pg";
import { requireTestDatabaseUrl } from "./test-database.mjs";

config({ quiet: true });
const url = requireTestDatabaseUrl(process.env.TEST_DATABASE_URL);
const pool = new pg.Pool({ connectionString: url, connectionTimeoutMillis: 5000 });
const memo = `story22-http-${randomUUID()}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3200"], {
  env: { ...process.env, DATABASE_URL: url, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"],
});
server.stderr.resume(); // Do not forward potentially sensitive server output.
try {
  await new Promise((resolve, reject) => {
    let output = "";
    const timer = setTimeout(() => reject(new Error("Server readiness timeout")), 15000);
    server.stdout.on("data", chunk => {
      output += chunk.toString();
      if (output.includes("Ready")) { clearTimeout(timer); resolve(); }
    });
    server.once("error", () => { clearTimeout(timer); reject(new Error("Could not start server")); });
    server.once("exit", () => { clearTimeout(timer); reject(new Error("Server exited; check build and port availability locally")); });
  });
  const input = { type: "EXPENSE", amount: 12000, date: "2026-11-01", category: "FOOD", memo };
  const post = value => fetch("http://127.0.0.1:3200/api/transactions", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value), signal: AbortSignal.timeout(10000),
  });
  const response = await post(input);
  assert.equal(response.status, 201);
  const { data } = await response.json();
  assert.equal(data.date, input.date);
  const saved = await pool.query('SELECT amount, memo, date::text FROM "Transaction" WHERE id = $1', [data.id]);
  assert.deepEqual(saved.rows, [{ amount: input.amount, memo, date: input.date }]);
  const invalid = await post({ ...input, amount: 0 });
  assert.equal(invalid.status, 400);
  const count = await pool.query('SELECT count(*)::int AS n FROM "Transaction" WHERE memo = $1', [memo]);
  assert.equal(count.rows[0].n, 1);
  console.log("Production HTTP smoke passed: 201 with persisted data; 400 without additional data.");
} catch {
  console.error("Production API smoke failed. Review local configuration without sharing raw credentials or logs.");
  process.exitCode = 1;
} finally {
  try { await pool.query('DELETE FROM "Transaction" WHERE memo = $1', [memo]); }
  catch { console.error("Test data cleanup failed; review the dedicated test DB locally."); process.exitCode = 1; }
  finally {
    await pool.end();
    if (server.exitCode === null && server.signalCode === null) {
      const exit = once(server, "exit");
      server.kill();
      const force = setTimeout(() => server.kill("SIGKILL"), 5000);
      await exit;
      clearTimeout(force);
    }
  }
}
