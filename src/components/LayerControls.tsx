export interface LayerState {
  orbits: boolean;
  groundTracks: boolean;
  subpoints: boolean;
  connectors: boolean;
}

export type OrbitViewMode = "fixed" | "observer" | "inertial";
export type ImageryMode = "detailed" | "bundled";

interface LayerControlsProps {
  value: LayerState;
  onChange: (value: LayerState) => void;
  imageryMode: ImageryMode;
  onImageryModeChange: (value: ImageryMode) => void;
}

const LABELS: Record<keyof LayerState, string> = {
  orbits: "軌道線",
  groundTracks: "地上軌跡",
  subpoints: "衛星直下点",
  connectors: "衛星—直下点"
};

export function LayerControls({ value, imageryMode, onChange, onImageryModeChange }: LayerControlsProps) {
  return (
    <>
      <section className="imagery-controls">
        <p className="panel-label">BASE MAP</p>
        <div className="view-mode" aria-label="背景地図">
          <button type="button" className={imageryMode === "detailed" ? "active" : ""} aria-pressed={imageryMode === "detailed"} onClick={() => onImageryModeChange("detailed")}>詳細地図</button>
          <button type="button" className={imageryMode === "bundled" ? "active" : ""} aria-pressed={imageryMode === "bundled"} onClick={() => onImageryModeChange("bundled")}>同梱地図</button>
        </div>
        <p className="view-note">詳細地図は OpenStreetMap へ接続します。</p>
      </section>
      <section className="layer-controls">
        <p className="panel-label">LAYERS</p>
        {Object.entries(LABELS).map(([key, label]) => {
          const layer = key as keyof LayerState;
          return <label key={key}><span>{label}</span><input type="checkbox" checked={value[layer]} onChange={() => onChange({ ...value, [layer]: !value[layer] })} /></label>;
        })}
      </section>
    </>
  );
}
