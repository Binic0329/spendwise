import { describe, expect, it } from "vitest";
import { currentMonthInKorea, getMonthRange, todayInKorea } from "./monthly";

describe("monthly transaction dates", () => {
  it.each([
    ["2024-02", "2024-02-29"],
    ["2026-02", "2026-02-28"],
    ["2026-12", "2026-12-31"],
    ["9999-12", "9999-12-31"],
  ])("includes the full calendar month %s", (month, lastDay) => {
    const range = getMonthRange(month);
    expect(range?.start.toISOString()).toBe(`${month}-01T00:00:00.000Z`);
    expect(range?.end.toISOString()).toBe(`${lastDay}T00:00:00.000Z`);
  });

  it.each(["", "0000-01", "2026-1", "2026-00", "2026-13", "2026-01-01"])(
    "rejects an invalid month %j",
    month => expect(getMonthRange(month)).toBeNull(),
  );

  it("takes the default month from the Korean calendar at midnight", () => {
    expect(currentMonthInKorea(new Date("2026-12-31T14:59:59Z"))).toBe("2026-12");
    expect(currentMonthInKorea(new Date("2026-12-31T15:00:00Z"))).toBe("2027-01");
  });
  it("uses the Korean calendar day for today's date", () => {
    expect(todayInKorea(new Date("2026-12-17T14:59:59Z"))).toBe("2026-12-17");
    expect(todayInKorea(new Date("2026-12-17T15:00:00Z"))).toBe("2026-12-18");
    expect(todayInKorea(new Date("2026-12-31T15:00:00Z"))).toBe("2027-01-01");
  });
});
