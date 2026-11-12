// Fail closed before migration or test writes. Never include the supplied URL in errors.
export function requireTestDatabaseUrl(value) {
  const message = "TEST_DATABASE_URL must target a loopback PostgreSQL database named spendwise_test, without URL options.";
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(message);
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.pathname !== "/spendwise_test" ||
    url.search || url.hash
  ) {
    throw new Error(message);
  }
  return value;
}
