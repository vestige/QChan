import type { SatellitePass } from "../lib/passes";
import type { TimeZoneMode } from "../lib/time";

export interface ObserverLocation { latitudeDeg: number; longitudeDeg: number; }

interface ObserverPanelProps {
  value: ObserverLocation;
  satelliteId: string | null;
  passes: SatellitePass[];
  isDemo: boolean;
  timeZone: TimeZoneMode;
  onChange: (value: ObserverLocation) => void;
  onShowLocation: () => void;
}

function displayTime(date: Date, timeZone: TimeZoneMode): string {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: timeZone === "JST" ? "Asia/Tokyo" : "UTC",
    month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false
  }).format(date);
}

export function ObserverPanel({ value, satelliteId, passes, isDemo, timeZone, onChange, onShowLocation }: ObserverPanelProps) {
  const change = (key: keyof ObserverLocation, raw: string) => {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) onChange({ ...value, [key]: parsed });
  };
  return (
    <section className="observer-panel">
      <p className="panel-label">OBSERVER</p>
      <h2>観測地点と通過時刻</h2>
      <div className="observer-inputs">
        <label>緯度<input type="number" min="-90" max="90" step="0.0001" value={value.latitudeDeg} onChange={(event) => change("latitudeDeg", event.target.value)} /></label>
        <label>経度<input type="number" min="-180" max="180" step="0.0001" value={value.longitudeDeg} onChange={(event) => change("longitudeDeg", event.target.value)} /></label>
      </div>
      <button type="button" className="observer-map-button" onClick={onShowLocation}>この地点を地図で見る</button>
      <p className="privacy-note">住所は入力不要です。座標はこの画面内だけで使い、保存・送信しません。</p>
      <p className="pass-heading">{satelliteId ?? "衛星未選択"}・仰角10°以上</p>
      {passes.length ? (
        <ol className="pass-list">{passes.slice(0, 3).map((pass) => <li key={pass.start.toISOString()}>
          <strong>{displayTime(pass.start, timeZone)}–{displayTime(pass.end, timeZone)}</strong>
          <span>最高 {pass.maxElevationDeg.toFixed(0)}°</span>
        </li>)}</ol>
      ) : <p className="no-pass">軌道データの期間内に通過はありません。</p>}
      <p className="observer-note">時刻は読み込んだ軌道データの範囲内だけを計算します。{isDemo && " 現在は架空データによる結果です。"}</p>
    </section>
  );
}
