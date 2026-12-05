import type { QzssMetadata } from "../types/data";

interface DataStatusProps {
  metadata: QzssMetadata | null;
}

function dateTime(value: string): string {
  return new Intl.DateTimeFormat("ja-JP", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "UTC"
  }).format(new Date(value));
}

export function DataStatus({ metadata }: DataStatusProps) {
  if (!metadata) return <p className="muted">メタデータ未読込</p>;

  return (
    <dl className="status-grid">
      <div><dt>プロダクト</dt><dd>{metadata.orbitProduct}</dd></div>
      <div><dt>有効期間 (UTC)</dt><dd>{dateTime(metadata.startTime)} — {dateTime(metadata.endTime)}</dd></div>
      <div><dt>衛星</dt><dd>{metadata.satelliteIds.join(" · ")}</dd></div>
      <div><dt>座標系</dt><dd>{metadata.coordinateSystem} / ECEF (FIXED)</dd></div>
    </dl>
  );
}

