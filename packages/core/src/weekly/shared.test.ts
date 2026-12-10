import { describe, expect, it } from "vitest";
import { addDays, agreePercent, divisiveness, formatWeek, lastCompleteWeek, mostDivisive, weekStartOf } from "./shared";

describe("weekly dates", () => {
  it("finds the Monday of a week in UTC", () => {
    expect(weekStartOf(new Date("2026-12-09T12:00:00Z"))).toBe("2026-12-07"); // Wednesday
    expect(weekStartOf(new Date("2026-12-07T00:00:00Z"))).toBe("2026-12-07"); // Monday
    expect(weekStartOf(new Date("2026-12-13T23:59:59Z"))).toBe("2026-12-07"); // Sunday
  });

  it("covers the last full week", () => {
    expect(lastCompleteWeek(new Date("2026-12-09T12:00:00Z"))).toEqual({ start: "2026-11-30", end: "2026-12-07" });
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
  });

  it("formats week ranges", () => {
    expect(formatWeek("2026-12-07", "2026-12-14")).toBe("7–13 Dec 2026");
    expect(formatWeek("2026-11-30", "2026-12-07")).toBe("30 Nov–6 Dec 2026");
  });
});

describe("most divisive take", () => {
  it("prefers an even split, then more votes", () => {
    const takes = [
      { id: "a", agree_count: 9, disagree_count: 1 },
      { id: "b", agree_count: 3, disagree_count: 3 },
      { id: "c", agree_count: 5, disagree_count: 5 },
      { id: "d", agree_count: 1, disagree_count: 1 }, // too few votes
    ];
    expect(mostDivisive(takes)?.id).toBe("c");
    expect(divisiveness(5, 5)).toBe(1);
    expect(divisiveness(10, 0)).toBe(0);
    expect(agreePercent(2, 1)).toBe(67);
  });

  it("returns nothing rather than inventing a winner", () => {
    expect(mostDivisive([{ agree_count: 1, disagree_count: 0 }])).toBeNull();
  });
});
