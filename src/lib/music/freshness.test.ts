import { describe, expect, it } from "vitest";
import { ProviderError } from "@tunemate/core/music/types";
import { afterFailedRefresh, CLEAR_AFTER_DAYS, REFRESH_AFTER_DAYS } from "./freshness";

const now = Date.parse("2027-01-31T00:00:00Z");
const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString();

describe("YouTube's 30-day rule", () => {
  it("leaves time to retry and acts before day 30", () => {
    expect(REFRESH_AFTER_DAYS).toBeLessThan(CLEAR_AFTER_DAYS);
    expect(CLEAR_AFTER_DAYS).toBeLessThan(30);
  });
  it("retries until the deadline, then clears", () => {
    const gone = new ProviderError("NOT_FOUND", "gone");
    expect(afterFailedRefresh(daysAgo(21), gone, now)).toBe("retry");
    expect(afterFailedRefresh(daysAgo(29), gone, now)).toBe("clear");
  });
  it("never clears because of our own fault", () => {
    expect(afterFailedRefresh(daysAgo(40), new Error("database down"), now)).toBe("retry");
    expect(afterFailedRefresh(daysAgo(40), new ProviderError("NOT_CONFIGURED", "no key"), now)).toBe("retry");
  });
});
