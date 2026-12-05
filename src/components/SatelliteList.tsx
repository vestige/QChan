import { satelliteInfo } from "../types/satellite";

interface SatelliteListProps {
  ids: string[];
  selectedId: string | null;
  hiddenIds: Set<string>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onSetAllVisible: (visible: boolean) => void;
}

export function SatelliteList({ ids, selectedId, hiddenIds, onSelect, onToggle, onSetAllVisible }: SatelliteListProps) {
  const visibleCount = ids.filter((id) => !hiddenIds.has(id)).length;
  return (
    <section className="satellite-list">
      <div className="panel-heading">
        <div><p className="panel-label">CONSTELLATION</p><h2>衛星一覧</h2></div>
        <span className="visible-count">表示中 {visibleCount} / {ids.length}</span>
      </div>
      <div className="satellite-actions">
        <button className="text-button" type="button" onClick={() => onSetAllVisible(true)}>すべて表示</button>
        <button className="text-button" type="button" onClick={() => onSetAllVisible(false)}>すべて隠す</button>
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
              <label className="visibility-check" aria-label={`${id}を表示`}>
                <input type="checkbox" checked={visible} onChange={() => onToggle(id)} />
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
