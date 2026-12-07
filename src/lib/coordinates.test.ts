import { describe, expect, it } from "vitest";

import { ecefToGeodetic, geodeticToEcef, horizontalPositionFromEcef } from "./coordinates";

describe("ecefToGeodetic", () => {
  it("赤道上のECEFを経緯度へ変換する", () => {
    const result = ecefToGeodetic({ xM: 6_378_137, yM: 0, zM: 0 });
    expect(result.latitudeDeg).toBeCloseTo(0, 8);
    expect(result.longitudeDeg).toBeCloseTo(0, 8);
    expect(result.heightM).toBeCloseTo(0, 5);
  });

  it("経度90度と高度を保持する", () => {
    const result = ecefToGeodetic({ xM: 0, yM: 6_379_137, zM: 0 });
    expect(result.longitudeDeg).toBeCloseTo(90, 8);
    expect(result.heightM).toBeCloseTo(1000, 5);
  });

  it("北極を扱う", () => {
    const result = ecefToGeodetic({ xM: 0, yM: 0, zM: 6_356_752.314245 });
    expect(result.latitudeDeg).toBeCloseTo(90, 8);
    expect(result.heightM).toBeCloseTo(0, 3);
  });
});

describe("horizontalPositionFromEcef", () => {
  it("places a satellite directly above the observer at the zenith", () => {
    const satellite = geodeticToEcef(35, 139, 20_000_000);
    const result = horizontalPositionFromEcef(satellite, 35, 139);
    expect(result.elevationDeg).toBeCloseTo(90, 6);
  });

  it("reports north as zero-degree azimuth", () => {
    const satellite = geodeticToEcef(45, 139, 20_000_000);
    const result = horizontalPositionFromEcef(satellite, 35, 139);
    expect(result.azimuthDeg).toBeCloseTo(0, 6);
    expect(result.elevationDeg).toBeGreaterThan(0);
  });
});
