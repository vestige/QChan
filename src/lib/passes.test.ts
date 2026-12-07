import { describe, expect, it } from "vitest";
import { geodeticToEcef } from "./coordinates";
import { findPasses } from "./passes";

describe("findPasses", () => {
  it("groups consecutive samples above the elevation mask", () => {
    const overhead = geodeticToEcef(35, 139, 20_000_000);
    const opposite = geodeticToEcef(-35, -41, 20_000_000);
    const base = Date.parse("2026-01-01T00:00:00Z");
    const samples = [opposite, overhead, overhead, opposite].map((position, index) => ({
      ...position, time: new Date(base + index * 60_000)
    }));
    const passes = findPasses(samples, 35, 139, 10);
    expect(passes).toHaveLength(1);
    expect(passes[0].start.toISOString()).toBe("2026-01-01T00:01:00.000Z");
    expect(passes[0].end.toISOString()).toBe("2026-01-01T00:02:00.000Z");
    expect(passes[0].maxElevationDeg).toBeCloseTo(90, 6);
  });
});
