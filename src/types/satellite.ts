export interface SatelliteInfo {
  id: string;
  name: string;
  orbit: "QZO" | "GEO" | "不明";
}

export interface SatelliteSnapshot extends SatelliteInfo {
  time: Date;
  latitudeDeg: number;
  longitudeDeg: number;
  heightM: number;
  xM: number;
  yM: number;
  zM: number;
  predicted: boolean;
}

export const SATELLITES: Record<string, Omit<SatelliteInfo, "id">> = {
  J02: { name: "QZS-2", orbit: "QZO" },
  J03: { name: "QZS-4", orbit: "QZO" },
  J04: { name: "QZS-1R", orbit: "QZO" },
  J07: { name: "QZS-3", orbit: "GEO" },
  J08: { name: "QZS-6", orbit: "GEO" }
};

export function satelliteInfo(id: string): SatelliteInfo {
  return { id, ...(SATELLITES[id] ?? { name: "不明", orbit: "不明" }) };
}
