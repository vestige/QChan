import { elevationDegFromEcef, type EcefPosition } from "./coordinates";

export interface OrbitSample extends EcefPosition { time: Date; }
export interface SatellitePass { start: Date; end: Date; peak: Date; maxElevationDeg: number; }

export function findPasses(
  samples: OrbitSample[], latitudeDeg: number, longitudeDeg: number, minimumElevationDeg = 10
): SatellitePass[] {
  const passes: SatellitePass[] = [];
  let current: SatellitePass | null = null;
  for (const sample of samples) {
    const elevation = elevationDegFromEcef(sample, latitudeDeg, longitudeDeg);
    if (elevation >= minimumElevationDeg) {
      if (!current) current = { start: sample.time, end: sample.time, peak: sample.time, maxElevationDeg: elevation };
      current.end = sample.time;
      if (elevation > current.maxElevationDeg) {
        current.peak = sample.time;
        current.maxElevationDeg = elevation;
      }
    } else if (current) {
      passes.push(current);
      current = null;
    }
  }
  if (current) passes.push(current);
  return passes;
}
