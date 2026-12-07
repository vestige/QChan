import { describe, expect, it } from "vitest";
import { findNamedLocation } from "./locations";

describe("findNamedLocation", () => {
  it("finds Japanese prefecture and city names", () => {
    expect(findNamedLocation("東京")?.longitudeDeg).toBeCloseTo(139.7671);
    expect(findNamedLocation("栃木")?.latitudeDeg).toBeCloseTo(36.5551);
    expect(findNamedLocation("宇都宮")?.name).toContain("栃木県");
  });

  it("supports romanized names and rejects empty input", () => {
    expect(findNamedLocation("TOKYO")?.name).toContain("東京都");
    expect(findNamedLocation("  ")).toBeUndefined();
  });
});
