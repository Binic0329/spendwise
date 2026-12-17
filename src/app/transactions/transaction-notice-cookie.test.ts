import { expect, it } from "vitest";
import { formatTransactionNotice } from "./transaction-notice-cookie";

it("names the list month and adds the moved month only when it differs", () => {
  expect(formatTransactionNotice("created", "2026-12")).toBe("created.2026-12");
  expect(formatTransactionNotice("edited", "2026-12", "2026-12")).toBe("edited.2026-12");
  expect(formatTransactionNotice("edited", "2026-12", "2027-01")).toBe("edited.2026-12.2027-01");
});
