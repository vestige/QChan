import type { QzssMetadata } from "../types/data";

export function dataUrl(filename: string, baseUrl = import.meta.env.BASE_URL): string {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}data/${filename}`;
}

export async function loadMetadata(fetcher: typeof fetch = fetch): Promise<QzssMetadata> {
  const response = await fetcher(dataUrl("metadata.json"));
  if (!response.ok) {
    throw new Error(`メタデータを読み込めませんでした (HTTP ${response.status})`);
  }
  const metadata = (await response.json()) as QzssMetadata;
  if (!metadata.schemaVersion || !Array.isArray(metadata.satelliteIds)) {
    throw new Error("メタデータの形式が不正です");
  }
  return metadata;
}

