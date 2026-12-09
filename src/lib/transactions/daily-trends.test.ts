import { describe, expect, it } from "vitest";
import { recentDateRange, summarizeDailyTrends } from "./daily-trends";

describe("recentDateRange", () => {
  it("uses today's date in Korea and crosses the year boundary", () => {
    const now = new Date("2025-12-31T15:30:00Z");

    expect(recentDateRange(7, now)).toEqual({
      start: new Date("2025-12-26"),
      end: new Date("2026-01-01"),
    });
  });

  it("includes exactly 30 dates across a leap day", () => {
    const range = recentDateRange(30, new Date("2028-03-01T15:00:00Z"));
    const trends = summarizeDailyTrends(range, []);

    expect(trends).toHaveLength(30);
    expect(trends[0]?.date).toBe("2028-02-02");
    expect(trends.at(-1)?.date).toBe("2028-03-02");
    expect(trends).toContainEqual({ date: "2028-02-29", income: BigInt(0), expense: BigInt(0) });
  });
});

describe("summarizeDailyTrends", () => {
  it("sums both types separately, including boundary days, and fills missing days", () => {
    const range = recentDateRange(7, new Date("2026-01-07T12:00:00Z"));
    const trends = summarizeDailyTrends(range, [
      { date: new Date("2026-01-07"), amount: 80, type: "INCOME" },
      { date: new Date("2026-01-01"), amount: 35, type: "EXPENSE" },
      { date: new Date("2026-01-07"), amount: 20, type: "INCOME" },
      { date: new Date("2026-01-07"), amount: 30, type: "EXPENSE" },
      { date: new Date("2025-12-31"), amount: 40, type: "EXPENSE" },
      { date: new Date("2026-01-08"), amount: 50, type: "INCOME" },
    ]);

    expect(trends).toHaveLength(7);
    expect(trends[0]).toEqual({ date: "2026-01-01", income: BigInt(0), expense: BigInt(35) });
    expect(trends[1]).toEqual({ date: "2026-01-02", income: BigInt(0), expense: BigInt(0) });
    expect(trends.at(-1)).toEqual({ date: "2026-01-07", income: BigInt(100), expense: BigInt(30) });
  });
});
