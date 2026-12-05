export interface LayerState {
  orbits: boolean;
  groundTracks: boolean;
  subpoints: boolean;
  connectors: boolean;
}

interface LayerControlsProps {
  value: LayerState;
  onChange: (value: LayerState) => void;
}

const LABELS: Record<keyof LayerState, string> = {
  orbits: "軌道線",
  groundTracks: "地上軌跡",
  subpoints: "衛星直下点",
  connectors: "衛星—直下点"
};

export function LayerControls({ value, onChange }: LayerControlsProps) {
  return (
    <section className="layer-controls">
      <p className="panel-label">LAYERS</p>
      {Object.entries(LABELS).map(([key, label]) => {
        const layer = key as keyof LayerState;
        return <label key={key}><span>{label}</span><input type="checkbox" checked={value[layer]} onChange={() => onChange({ ...value, [layer]: !value[layer] })} /></label>;
      })}
    </section>
  );
}
