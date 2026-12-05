import { formatDateTime, type TimeZoneMode } from "../lib/time";

interface TimeControlsProps {
  currentTime: Date | null;
  playing: boolean;
  speed: number;
  timeZone: TimeZoneMode;
  inRange: boolean;
  onPlayToggle: () => void;
  onSpeedChange: (speed: number) => void;
  onGoStart: () => void;
  onGoNow: () => void;
  onTimeZoneChange: (mode: TimeZoneMode) => void;
  onResetCamera: () => void;
}

export function TimeControls(props: TimeControlsProps) {
  return (
    <div className="time-controls">
      <div className="transport">
        <button type="button" className="transport-main" onClick={props.onPlayToggle}>{props.playing ? "一時停止" : "再生"}</button>
        <button type="button" onClick={props.onGoStart}>開始時刻</button>
        <button type="button" onClick={props.onGoNow}>現在時刻</button>
        <button type="button" onClick={props.onResetCamera}>地球全体</button>
      </div>
      <div className="simulation-time">
        <span>SIMULATION TIME · {props.timeZone}</span>
        <strong>{props.currentTime ? formatDateTime(props.currentTime, props.timeZone) : "----/--/-- --:--:--"}</strong>
        {!props.inRange && <em>データ有効期間外</em>}
      </div>
      <div className="time-options">
        <select aria-label="再生速度" value={props.speed} onChange={(event) => props.onSpeedChange(Number(event.target.value))}>
          {[1, 60, 600, 3600].map((speed) => <option value={speed} key={speed}>{speed}×</option>)}
        </select>
        <div className="segmented" aria-label="時刻表示"><button type="button" className={props.timeZone === "UTC" ? "active" : ""} onClick={() => props.onTimeZoneChange("UTC")}>UTC</button><button type="button" className={props.timeZone === "JST" ? "active" : ""} onClick={() => props.onTimeZoneChange("JST")}>JST</button></div>
      </div>
    </div>
  );
}
