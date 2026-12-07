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
const TO_RADIANS = Math.PI / 180;

export function geodeticToEcef(latitudeDeg: number, longitudeDeg: number, heightM = 0): EcefPosition {
  const latitude = latitudeDeg * TO_RADIANS;
  const longitude = longitudeDeg * TO_RADIANS;
  const sinLatitude = Math.sin(latitude);
  const normal = SEMI_MAJOR_AXIS_M / Math.sqrt(1 - E2 * sinLatitude ** 2);
  return {
    xM: (normal + heightM) * Math.cos(latitude) * Math.cos(longitude),
    yM: (normal + heightM) * Math.cos(latitude) * Math.sin(longitude),
    zM: (normal * (1 - E2) + heightM) * sinLatitude
  };
}

export function elevationDegFromEcef(
  satellite: EcefPosition,
  observerLatitudeDeg: number,
  observerLongitudeDeg: number,
  observerHeightM = 0
): number {
  const observer = geodeticToEcef(observerLatitudeDeg, observerLongitudeDeg, observerHeightM);
  const latitude = observerLatitudeDeg * TO_RADIANS;
  const longitude = observerLongitudeDeg * TO_RADIANS;
  const dx = satellite.xM - observer.xM;
  const dy = satellite.yM - observer.yM;
  const dz = satellite.zM - observer.zM;
  const east = -Math.sin(longitude) * dx + Math.cos(longitude) * dy;
  const north = -Math.sin(latitude) * Math.cos(longitude) * dx
    - Math.sin(latitude) * Math.sin(longitude) * dy
    + Math.cos(latitude) * dz;
  const up = Math.cos(latitude) * Math.cos(longitude) * dx
    + Math.cos(latitude) * Math.sin(longitude) * dy
    + Math.sin(latitude) * dz;
  return Math.atan2(up, Math.hypot(east, north)) * TO_DEGREES;
}

export interface HorizontalPosition {
  azimuthDeg: number;
  elevationDeg: number;
}

export function horizontalPositionFromEcef(
  satellite: EcefPosition,
  observerLatitudeDeg: number,
  observerLongitudeDeg: number,
  observerHeightM = 0
): HorizontalPosition {
  const observer = geodeticToEcef(observerLatitudeDeg, observerLongitudeDeg, observerHeightM);
  const latitude = observerLatitudeDeg * TO_RADIANS;
  const longitude = observerLongitudeDeg * TO_RADIANS;
  const dx = satellite.xM - observer.xM;
  const dy = satellite.yM - observer.yM;
  const dz = satellite.zM - observer.zM;
  const east = -Math.sin(longitude) * dx + Math.cos(longitude) * dy;
  const north = -Math.sin(latitude) * Math.cos(longitude) * dx
    - Math.sin(latitude) * Math.sin(longitude) * dy
    + Math.cos(latitude) * dz;
  const up = Math.cos(latitude) * Math.cos(longitude) * dx
    + Math.cos(latitude) * Math.sin(longitude) * dy
    + Math.sin(latitude) * dz;
  const azimuthDeg = (Math.atan2(east, north) * TO_DEGREES + 360) % 360;
  return { azimuthDeg, elevationDeg: Math.atan2(up, Math.hypot(east, north)) * TO_DEGREES };
}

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
