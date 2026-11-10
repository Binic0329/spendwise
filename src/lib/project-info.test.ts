import { describe, expect, it } from "vitest";
import { getProjectDisplayName } from "./project-info";

describe("getProjectDisplayName", () => {
  it.each([
    ["spendwise", "Spendwise"],
    ["SpendWise", "SpendWise"],
    ["  spendwise  ", "Spendwise"],
    ["x", "X"],
    ["", "Spendwise"],
    [" \t\n ", "Spendwise"],
  ])("formats %j as %j", (input, expected) => {
    expect(getProjectDisplayName(input)).toBe(expected);
  });
});
