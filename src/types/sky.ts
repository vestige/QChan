export interface SkyPoint {
  azimuthDeg: number;
  elevationDeg: number;
}

export interface SatelliteSkyPosition extends SkyPoint {
  satelliteId: string;
}

export interface SkyTrackSegment {
  satelliteId: string;
  predicted: boolean;
  points: SkyPoint[];
}
