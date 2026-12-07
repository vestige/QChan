import { horizontalPositionFromEcef } from "../lib/coordinates";
import type { OrbitSample } from "../lib/passes";
import type { SatelliteSnapshot } from "../types/satellite";
import type { ObserverLocation } from "./ObserverPanel";

interface SkyPlotProps {
  satelliteId: string | null;
  samples: OrbitSample[];
  snapshot: SatelliteSnapshot | null;
  observer: ObserverLocation;
}

function plotPoint(azimuthDeg: number, elevationDeg: number, radius = 210): { x: number; y: number } {
  const distance = radius * (1 - Math.max(0, Math.min(90, elevationDeg)) / 90);
  const angle = azimuthDeg * Math.PI / 180;
  return { x: 250 + Math.sin(angle) * distance, y: 250 - Math.cos(angle) * distance };
}

function pathFromSamples(samples: OrbitSample[], observer: ObserverLocation): string {
  let drawing = false;
  const parts: string[] = [];
  for (const sample of samples) {
    const horizontal = horizontalPositionFromEcef(sample, observer.latitudeDeg, observer.longitudeDeg);
    if (horizontal.elevationDeg < 0) {
      drawing = false;
      continue;
    }
    const point = plotPoint(horizontal.azimuthDeg, horizontal.elevationDeg);
    parts.push(`${drawing ? "L" : "M"}${point.x.toFixed(1)},${point.y.toFixed(1)}`);
    drawing = true;
  }
  return parts.join(" ");
}

export function SkyPlot({ satelliteId, samples, snapshot, observer }: SkyPlotProps) {
  const daySamples = snapshot
    ? samples.filter((sample) => Math.abs(sample.time.getTime() - snapshot.time.getTime()) <= 12 * 60 * 60 * 1000)
    : samples.slice(0, Math.ceil(86_164 / 120));
  const current = snapshot && satelliteId === snapshot.id
    ? horizontalPositionFromEcef(snapshot, observer.latitudeDeg, observer.longitudeDeg)
    : null;
  const currentPoint = current && current.elevationDeg >= 0 ? plotPoint(current.azimuthDeg, current.elevationDeg) : null;
  const path = pathFromSamples(daySamples, observer);
  return (
    <div className="sky-plot">
      <div className="sky-plot-heading">
        <div><p className="panel-label">OBSERVER SKY</p><h2>{satelliteId ?? "衛星未選択"}を観測地点から見上げる</h2></div>
        {current && <div className={current.elevationDeg >= 10 ? "sky-reading visible" : "sky-reading"}><strong>仰角 {current.elevationDeg.toFixed(1)}°</strong><span>方位 {current.azimuthDeg.toFixed(0)}°</span></div>}
      </div>
      <svg viewBox="0 0 500 500" role="img" aria-label={`${satelliteId ?? "衛星"}の観測地点から見た空での軌跡`}>
        <circle cx="250" cy="250" r="210" className="sky-horizon" />
        <circle cx="250" cy="250" r="140" className="sky-ring" />
        <circle cx="250" cy="250" r="70" className="sky-ring" />
        <line x1="40" y1="250" x2="460" y2="250" className="sky-axis" />
        <line x1="250" y1="40" x2="250" y2="460" className="sky-axis" />
        <text x="250" y="27" className="sky-direction">北</text><text x="478" y="256" className="sky-direction">東</text>
        <text x="250" y="488" className="sky-direction">南</text><text x="22" y="256" className="sky-direction">西</text>
        <text x="258" y="106" className="sky-angle">30°</text><text x="258" y="176" className="sky-angle">60°</text><text x="258" y="244" className="sky-angle">天頂</text>
        {path && <path d={path} className="sky-track" />}
        {currentPoint && <><circle cx={currentPoint.x} cy={currentPoint.y} r="9" className="sky-current" /><text x={currentPoint.x + 13} y={currentPoint.y - 10} className="sky-current-label">{satelliteId}</text></>}
      </svg>
      <p className="sky-plot-note">中心が天頂90°、外周が地平線0°です。線は表示時刻の前後約12時間で地平線より上に見える経路です。</p>
    </div>
  );
}
