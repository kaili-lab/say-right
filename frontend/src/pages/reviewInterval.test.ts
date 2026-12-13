import { describe, expect, it } from "vitest";

import { formatReviewInterval } from "./reviewInterval";

const PREVIEWED_AT = "2026-01-01T12:00:00Z";

describe("formatReviewInterval", () => {
  it.each([
    ["2026-01-01T12:01:00Z", "1 分钟后"],
    ["2026-01-01T12:05:30Z", "6 分钟后"],
    ["2026-01-01T12:10:00Z", "10 分钟后"],
    ["2026-01-02T12:00:00Z", "1 天后"],
    ["2026-01-09T12:00:00Z", "8 天后"],
  ])("formats %s as %s", (nextDueAt, expected) => {
    expect(formatReviewInterval(PREVIEWED_AT, nextDueAt)).toBe(expected);
  });
});
