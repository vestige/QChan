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
  viewMode: OrbitViewMode;
  onChange: (value: LayerState) => void;
  onViewModeChange: (value: OrbitViewMode) => void;
  imageryMode: ImageryMode;
  onImageryModeChange: (value: ImageryMode) => void;
}

const LABELS: Record<keyof LayerState, string> = {
  orbits: "軌道線",
  groundTracks: "地上軌跡",
  subpoints: "衛星直下点",
  connectors: "衛星—直下点"
};

export function LayerControls({ value, viewMode, imageryMode, onChange, onViewModeChange, onImageryModeChange }: LayerControlsProps) {
  return (
    <>
      <section className="view-controls">
        <p className="panel-label">REFERENCE FRAME</p>
        <div className="view-mode view-mode--three" aria-label="軌道表示座標系">
          <button type="button" className={viewMode === "fixed" ? "active" : ""} aria-pressed={viewMode === "fixed"} onClick={() => onViewModeChange("fixed")}>地球固定</button>
          <button type="button" className={viewMode === "observer" ? "active" : ""} aria-pressed={viewMode === "observer"} onClick={() => onViewModeChange("observer")}>観測地点</button>
          <button type="button" className={viewMode === "inertial" ? "active" : ""} aria-pressed={viewMode === "inertial"} onClick={() => onViewModeChange("inertial")}>慣性</button>
        </div>
        <p className="view-note">{viewMode === "fixed" ? "2D地図・地表基準の8の字（ECEF）" : viewMode === "observer" ? "観測地点から見上げた方位・仰角" : "3D地球・宇宙空間の周回軌道（ICRF）"}</p>
      </section>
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
