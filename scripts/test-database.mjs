// Fail closed before migration or test writes. Never include the supplied URL in errors.
function requireLoopbackDatabaseUrl(value, pathnamePattern, message) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(message);
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    !pathnamePattern.test(url.pathname) ||
    url.search || url.hash
  ) {
    throw new Error(message);
  }
  return value;
}

export function requireTestDatabaseUrl(value) {
  return requireLoopbackDatabaseUrl(value, /^\/spendwise_test$/, "TEST_DATABASE_URL must target a loopback PostgreSQL database named spendwise_test, without URL options.");
}

export function requireE2eDatabaseUrl(value) {
  return requireLoopbackDatabaseUrl(value, /^\/spendwise_test_e2e_[0-9a-f]{32}$/, "Run database browser tests with npm run test:e2e:db to provision an isolated database.");
}
