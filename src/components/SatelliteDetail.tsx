import { formatDateTime, type TimeZoneMode } from "../lib/time";
import type { SatelliteSnapshot } from "../types/satellite";

interface SatelliteDetailProps {
  snapshot: SatelliteSnapshot | null;
  timeZone: TimeZoneMode;
  onFlyTo: () => void;
}

const number = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 3 });

export function SatelliteDetail({ snapshot, timeZone, onFlyTo }: SatelliteDetailProps) {
  if (!snapshot) return <p className="muted">衛星を選択してください。</p>;
  return (
    <section className="satellite-detail">
      <div className="detail-title"><div><p className="panel-label">SELECTED SATELLITE</p><h2>{snapshot.name}</h2></div><span>{snapshot.id}</span></div>
      <button type="button" className="primary-button" onClick={onFlyTo}>この衛星へ移動</button>
      <dl className="detail-grid">
        <div><dt>軌道種別</dt><dd>{snapshot.orbit}</dd></div>
        <div><dt>データ種別</dt><dd>{snapshot.predicted ? "予測" : "観測に基づく推定"}</dd></div>
        <div><dt>緯度</dt><dd>{number.format(snapshot.latitudeDeg)}°</dd></div>
        <div><dt>経度</dt><dd>{number.format(snapshot.longitudeDeg)}°</dd></div>
        <div><dt>楕円体高</dt><dd>{number.format(snapshot.heightM / 1000)} km</dd></div>
        <div className="wide"><dt>ECEF X / Y / Z</dt><dd>{number.format(snapshot.xM / 1000)} / {number.format(snapshot.yM / 1000)} / {number.format(snapshot.zM / 1000)} km</dd></div>
        <div className="wide"><dt>表示時刻 ({timeZone})</dt><dd>{formatDateTime(snapshot.time, timeZone)}</dd></div>
      </dl>
    </section>
  );
}
