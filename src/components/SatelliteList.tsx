import { satelliteInfo } from "../types/satellite";

interface SatelliteListProps {
  ids: string[];
  selectedId: string | null;
  hiddenIds: Set<string>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
}

export function SatelliteList({ ids, selectedId, hiddenIds, onSelect, onToggle, onToggleAll }: SatelliteListProps) {
  const allVisible = ids.every((id) => !hiddenIds.has(id));
  return (
    <section className="satellite-list">
      <div className="panel-heading">
        <div><p className="panel-label">CONSTELLATION</p><h2>衛星一覧</h2></div>
        <button className="text-button" type="button" onClick={onToggleAll}>{allVisible ? "すべて隠す" : "すべて表示"}</button>
      </div>
      <ul>
        {ids.map((id) => {
          const info = satelliteInfo(id);
          const visible = !hiddenIds.has(id);
          return (
            <li key={id} className={selectedId === id ? "selected" : ""}>
              <button className="satellite-select" type="button" onClick={() => onSelect(id)}>
                <span className={`satellite-dot satellite-dot--${id}`} />
                <span><strong>{id}</strong><small>{info.name} · {info.orbit}</small></span>
              </button>
              <button className="visibility-button" type="button" aria-label={`${id}を${visible ? "隠す" : "表示"}`} aria-pressed={visible} onClick={() => onToggle(id)}>{visible ? "●" : "○"}</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
