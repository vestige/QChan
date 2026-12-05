export interface EcefPosition {
  xM: number;
  yM: number;
  zM: number;
}

export interface GeodeticPosition {
  latitudeDeg: number;
  longitudeDeg: number;
  heightM: number;
}

const SEMI_MAJOR_AXIS_M = 6_378_137;
const FLATTENING = 1 / 298.257_223_563;
const SEMI_MINOR_AXIS_M = SEMI_MAJOR_AXIS_M * (1 - FLATTENING);
const E2 = FLATTENING * (2 - FLATTENING);
const EP2 = (SEMI_MAJOR_AXIS_M ** 2 - SEMI_MINOR_AXIS_M ** 2) / SEMI_MINOR_AXIS_M ** 2;
const TO_DEGREES = 180 / Math.PI;

export function ecefToGeodetic({ xM, yM, zM }: EcefPosition): GeodeticPosition {
  const horizontal = Math.hypot(xM, yM);
  const longitude = Math.atan2(yM, xM);
  if (horizontal < 1e-9) {
    return {
      latitudeDeg: Math.sign(zM) * 90,
      longitudeDeg: 0,
      heightM: Math.abs(zM) - SEMI_MINOR_AXIS_M
    };
  }
  const theta = Math.atan2(zM * SEMI_MAJOR_AXIS_M, horizontal * SEMI_MINOR_AXIS_M);
  const sinTheta = Math.sin(theta);
  const cosTheta = Math.cos(theta);
  const latitude = Math.atan2(
    zM + EP2 * SEMI_MINOR_AXIS_M * sinTheta ** 3,
    horizontal - E2 * SEMI_MAJOR_AXIS_M * cosTheta ** 3
  );
  const normal = SEMI_MAJOR_AXIS_M / Math.sqrt(1 - E2 * Math.sin(latitude) ** 2);
  return {
    latitudeDeg: latitude * TO_DEGREES,
    longitudeDeg: longitude * TO_DEGREES,
    heightM: horizontal / Math.cos(latitude) - normal
  };
}
