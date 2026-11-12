import { describe, expect, it } from "vitest";
import { requireTestDatabaseUrl } from "../../scripts/test-database.mjs";

describe("test database safety boundary", () => {
  it("accepts only explicit loopback test databases", () => {
    for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
      const url = `postgresql://${host}:5433/spendwise_test`;
      expect(requireTestDatabaseUrl(url)).toBe(url);
    }
  });

  it.each([
    undefined,
    "invalid",
    "postgresql://localhost:5432/spendwise",
    "postgresql://db.example.invalid/spendwise_test",
    "https://localhost/spendwise_test",
    "postgresql://localhost/spendwise_test?options=-csearch_path=other",
    "postgresql://localhost/spendwise_test#fragment",
  ])("rejects an unsafe test target without echoing it (%#)", (value) => {
    expect(() => requireTestDatabaseUrl(value)).toThrow("TEST_DATABASE_URL must target");
    try {
      requireTestDatabaseUrl(value);
    } catch (error) {
      if (value) expect((error as Error).message).not.toContain(value);
    }
  });
});
