import { satelliteInfo } from "../types/satellite";
import type { SatelliteSkyPosition, SkyPoint, SkyTrackSegment } from "../types/sky";

interface SkyPlotProps {
  positions: SatelliteSkyPosition[];
  tracks: SkyTrackSegment[];
  hiddenIds: Set<string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const CENTER = 250;
const RADIUS = 205;

function project(point: SkyPoint): { x: number; y: number } {
  const radius = (90 - Math.max(0, point.elevationDeg)) / 90 * RADIUS;
  const azimuth = point.azimuthDeg * Math.PI / 180;
  return { x: CENTER + radius * Math.sin(azimuth), y: CENTER - radius * Math.cos(azimuth) };
}

function visiblePaths(points: SkyPoint[]): string[] {
  const paths: string[] = [];
  let current = "";
  for (const point of points) {
    if (point.elevationDeg < 0) {
      if (current) paths.push(current);
      current = "";
      continue;
    }
    const { x, y } = project(point);
    current += `${current ? " L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  if (current) paths.push(current);
  return paths;
}

export function SkyPlot({ positions, tracks, hiddenIds, selectedId, onSelect }: SkyPlotProps) {
  const visiblePositions = positions.filter((position) => !hiddenIds.has(position.satelliteId));
  return (
    <section className="sky-plot" aria-label="東京上空スカイプロット">
      <header className="sky-plot-header">
        <div><p className="panel-label">TOKYO SKY VIEW</p><h2>日本上空のみちびき</h2></div>
        <p>東京駅付近 · 中心が天頂 · 外周が地平線</p>
      </header>
      <div className="sky-layout">
        <svg className="sky-chart" viewBox="0 0 500 500" role="img" aria-label="方位角と仰角による衛星位置">
          <defs><clipPath id="horizon"><circle cx={CENTER} cy={CENTER} r={RADIUS} /></clipPath></defs>
          <circle className="sky-horizon" cx={CENTER} cy={CENTER} r={RADIUS} />
          {[20, 50, 70].map((elevation) => {
            const radius = (90 - elevation) / 90 * RADIUS;
            return <g key={elevation}><circle className="sky-ring" cx={CENTER} cy={CENTER} r={radius} /><text className="sky-ring-label" x={CENTER + 5} y={CENTER - radius + 13}>{elevation}°</text></g>;
          })}
          <line className="sky-axis" x1={CENTER} y1={CENTER - RADIUS} x2={CENTER} y2={CENTER + RADIUS} />
          <line className="sky-axis" x1={CENTER - RADIUS} y1={CENTER} x2={CENTER + RADIUS} y2={CENTER} />
          <text className="sky-direction" x={CENTER} y="25">N</text>
          <text className="sky-direction" x="476" y={CENTER + 5}>E</text>
          <text className="sky-direction" x={CENTER} y="490">S</text>
          <text className="sky-direction" x="24" y={CENTER + 5}>W</text>
          <text className="sky-zenith" x={CENTER} y={CENTER + 4}>天頂</text>
          <g clipPath="url(#horizon)">
            {tracks.filter((track) => !hiddenIds.has(track.satelliteId)).flatMap((track, trackIndex) =>
              visiblePaths(track.points).map((path, pathIndex) => (
                <path key={`${trackIndex}-${pathIndex}`} className={`sky-track sky-track--${track.satelliteId}${track.predicted ? " predicted" : ""}${selectedId === track.satelliteId ? " selected" : ""}`} d={path} />
              ))
            )}
          </g>
          {visiblePositions.filter((position) => position.elevationDeg >= 0).map((position) => {
            const { x, y } = project(position);
            return (
              <g key={position.satelliteId} className="sky-satellite" onClick={() => onSelect(position.satelliteId)} role="button" aria-label={`${position.satelliteId}を選択`}>
                <circle className={`sky-marker sky-marker--${position.satelliteId}${selectedId === position.satelliteId ? " selected" : ""}`} cx={x} cy={y} r="7" />
                <text className={`sky-id sky-id--${position.satelliteId}`} x={x + 10} y={y - 9}>{position.satelliteId}</text>
              </g>
            );
          })}
        </svg>
        <aside className="sky-readout">
          <p className="panel-label">CURRENT SKY POSITION</p>
          {visiblePositions.map((position) => {
            const info = satelliteInfo(position.satelliteId);
            return <button type="button" key={position.satelliteId} className={selectedId === position.satelliteId ? "selected" : ""} onClick={() => onSelect(position.satelliteId)}><i className={`satellite-dot satellite-dot--${position.satelliteId}`} /><span><strong>{position.satelliteId} · {info.orbit}</strong><small>{position.elevationDeg >= 0 ? `仰角 ${position.elevationDeg.toFixed(1)}° · 方位 ${position.azimuthDeg.toFixed(1)}°` : "地平線より下"}</small></span></button>;
          })}
          <p className="sky-note">QZOは日本の高い空に長く滞在します。GEOのJ07・J08は南の空のほぼ同じ位置に留まります。</p>
        </aside>
      </div>
    </section>
  );
}
