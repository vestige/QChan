import { describe, expect, it } from "vitest";

import { ecefToAzimuthElevation, geodeticToEcef } from "./topocentric";

const observer = { latitudeDeg: 35, longitudeDeg: 135, heightM: 0 };

describe("topocentric coordinates", () => {
  it("places a point above the observer at the zenith", () => {
    const origin = geodeticToEcef(observer);
    const latitude = observer.latitudeDeg * Math.PI / 180;
    const longitude = observer.longitudeDeg * Math.PI / 180;
    const position = {
      xM: origin.xM + Math.cos(latitude) * Math.cos(longitude) * 1_000,
      yM: origin.yM + Math.cos(latitude) * Math.sin(longitude) * 1_000,
      zM: origin.zM + Math.sin(latitude) * 1_000
    };
    expect(ecefToAzimuthElevation(position, observer).elevationDeg).toBeCloseTo(90, 8);
  });

  it("places an eastward point on the eastern horizon", () => {
    const origin = geodeticToEcef(observer);
    const longitude = observer.longitudeDeg * Math.PI / 180;
    const position = {
      xM: origin.xM - Math.sin(longitude) * 1_000,
      yM: origin.yM + Math.cos(longitude) * 1_000,
      zM: origin.zM
    };
    const sky = ecefToAzimuthElevation(position, observer);
    expect(sky.azimuthDeg).toBeCloseTo(90, 8);
    expect(sky.elevationDeg).toBeCloseTo(0, 8);
  });
});
