export interface QzssMetadata {
  schemaVersion: string;
  isDemo?: boolean;
  fetchedAt: string;
  provider: string;
  sourceUrl: string;
  sourceFilename: string;
  orbitProduct: string;
  startTime: string;
  endTime: string;
  sampleIntervalSeconds: number;
  satelliteIds: string[];
  coordinateSystem: string;
  sourceTimeSystem: string;
  outputTimeSystem: "UTC";
  containsPredictedData: boolean;
  usageTerms: string;
}

