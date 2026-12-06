import type { SkyPoint } from "../types/sky";

export interface GeodeticObserver {
  latitudeDeg: number;
  longitudeDeg: number;
  heightM: number;
}

export interface EcefPosition {
  xM: number;
  yM: number;
  zM: number;
}

const SEMI_MAJOR_AXIS_M = 6_378_137;
const ECCENTRICITY_SQUARED = 6.69437999014e-3;

function radians(degrees: number): number {
  return degrees * Math.PI / 180;
}

export function geodeticToEcef(observer: GeodeticObserver): EcefPosition {
  const latitude = radians(observer.latitudeDeg);
  const longitude = radians(observer.longitudeDeg);
  const sinLatitude = Math.sin(latitude);
  const cosLatitude = Math.cos(latitude);
  const radius = SEMI_MAJOR_AXIS_M / Math.sqrt(1 - ECCENTRICITY_SQUARED * sinLatitude ** 2);
  return {
    xM: (radius + observer.heightM) * cosLatitude * Math.cos(longitude),
    yM: (radius + observer.heightM) * cosLatitude * Math.sin(longitude),
    zM: (radius * (1 - ECCENTRICITY_SQUARED) + observer.heightM) * sinLatitude
  };
}

export function ecefToAzimuthElevation(position: EcefPosition, observer: GeodeticObserver): SkyPoint {
  const origin = geodeticToEcef(observer);
  const latitude = radians(observer.latitudeDeg);
  const longitude = radians(observer.longitudeDeg);
  const dx = position.xM - origin.xM;
  const dy = position.yM - origin.yM;
  const dz = position.zM - origin.zM;
  const east = -Math.sin(longitude) * dx + Math.cos(longitude) * dy;
  const north = -Math.sin(latitude) * Math.cos(longitude) * dx
    - Math.sin(latitude) * Math.sin(longitude) * dy
    + Math.cos(latitude) * dz;
  const up = Math.cos(latitude) * Math.cos(longitude) * dx
    + Math.cos(latitude) * Math.sin(longitude) * dy
    + Math.sin(latitude) * dz;
  const horizontal = Math.hypot(east, north);
  const azimuthDeg = (Math.atan2(east, north) * 180 / Math.PI + 360) % 360;
  const elevationDeg = Math.atan2(up, horizontal) * 180 / Math.PI;
  return { azimuthDeg, elevationDeg };
}
