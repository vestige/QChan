import { describe, expect, it } from "vitest";

import { formatDateTime, isWithinRange } from "./time";

describe("formatDateTime", () => {
  it("UTCとJSTを切り替える", () => {
    const value = new Date("2026-01-01T00:00:00Z");
    expect(formatDateTime(value, "UTC")).toContain("00:00:00");
    expect(formatDateTime(value, "JST")).toContain("09:00:00");
  });
});

describe("isWithinRange", () => {
  it("境界を有効期間に含める", () => {
    expect(isWithinRange(new Date("2026-01-01T00:00:00Z"), "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z")).toBe(true);
  });

  it("期間外を除外する", () => {
    expect(isWithinRange(new Date("2025-12-31T23:59:59Z"), "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z")).toBe(false);
  });
});
