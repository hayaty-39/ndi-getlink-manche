import { describe, expect, it } from "vitest";
import { formatClock } from "./formatClock";

describe("formatClock", () => {
  it.each([
    [0, "00:00"],
    [999, "00:00"],
    [1_000, "00:01"],
    [61_500, "01:01"],
    [5 * 60_000, "05:00"],
    [100 * 60_000, "100:00"],
    [-3_000, "00:00"],
  ])("%i ms → %s", (ms, expected) => {
    expect(formatClock(ms)).toBe(expected);
  });
});
