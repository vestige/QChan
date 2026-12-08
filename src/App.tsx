import { useCallback, useEffect, useRef, useState } from "react";

import { DataStatus } from "./components/DataStatus";
import { Globe, type GlobeHandle } from "./components/Globe";
import { LayerControls, type ImageryMode, type LayerState, type OrbitViewMode } from "./components/LayerControls";
import { ObserverPanel, type ObserverLocation } from "./components/ObserverPanel";
import { SatelliteDetail } from "./components/SatelliteDetail";
import { SatelliteList } from "./components/SatelliteList";
import { SkyPlot } from "./components/SkyPlot";
import { TimeControls } from "./components/TimeControls";
import { loadMetadata } from "./lib/data";
import { isWithinRange, type TimeZoneMode } from "./lib/time";
import type { QzssMetadata } from "./types/data";
import { satelliteInfo, type SatelliteSnapshot } from "./types/satellite";
import type { OrbitSample, SatellitePass } from "./lib/passes";
import "./App.css";

type LoadState = "loading" | "ready" | "error";
type DetailTab = "satellite" | "data";
type ControlTab = "satellites" | "display" | "observer";
const EMPTY_IDS: string[] = [];
const FIXED_LAYERS: LayerState = { orbits: false, groundTracks: true, subpoints: true, connectors: false };
const INERTIAL_LAYERS: LayerState = { orbits: true, groundTracks: false, subpoints: true, connectors: true };
const OBSERVER_LAYERS: LayerState = { orbits: false, groundTracks: false, subpoints: false, connectors: false };

export default function App() {
  const globeRef = useRef<GlobeHandle>(null);
  const [metadata, setMetadata] = useState<QzssMetadata | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [snapshot, setSnapshot] = useState<SatelliteSnapshot | null>(null);
  const [layers, setLayers] = useState<LayerState>(FIXED_LAYERS);
  const [viewMode, setViewMode] = useState<OrbitViewMode>("fixed");
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(3600);
  const [timeZone, setTimeZone] = useState<TimeZoneMode>("UTC");
  const [imageryMode, setImageryMode] = useState<ImageryMode>("detailed");
  const [observer, setObserver] = useState<ObserverLocation>({ latitudeDeg: 35.6812, longitudeDeg: 139.7671 });
  const [passes, setPasses] = useState<SatellitePass[]>([]);
  const [detailTab, setDetailTab] = useState<DetailTab>("satellite");
  const [controlTab, setControlTab] = useState<ControlTab>("satellites");
  const [orbitSamples, setOrbitSamples] = useState<OrbitSample[]>([]);

  const fail = useCallback((message: string) => { setError(message); setState("error"); }, []);
  const ready = useCallback(() => setState("ready"), []);
  const handleTimeChange = useCallback((time: Date, isPlaying: boolean, multiplier: number) => {
    setCurrentTime(time); setPlaying(isPlaying); setSpeed(multiplier);
  }, []);

  useEffect(() => {
    void loadMetadata().then((value) => {
      setMetadata(value);
      setSelectedId((current) => current ?? value.satelliteIds[0] ?? null);
    }).catch((reason: unknown) => {
      fail(reason instanceof Error ? reason.message : "メタデータの読み込みに失敗しました");
    });
  }, [fail]);

  const toggleSatellite = useCallback((id: string) => {
    setHiddenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const setAllVisible = useCallback((visible: boolean) => {
    const ids = metadata?.satelliteIds ?? EMPTY_IDS;
    setHiddenIds(visible ? new Set() : new Set(ids));
  }, [metadata]);

  const changeViewMode = useCallback((mode: OrbitViewMode) => {
    setViewMode(mode);
    setLayers(mode === "fixed" ? FIXED_LAYERS : mode === "observer" ? OBSERVER_LAYERS : INERTIAL_LAYERS);
  }, []);

  const togglePlaying = () => {
    const next = !playing;
    setPlaying(next);
    globeRef.current?.setPlaying(next);
  };
  const changeSpeed = (value: number) => { setSpeed(value); globeRef.current?.setSpeed(value); };
  const inRange = Boolean(currentTime && metadata && isWithinRange(currentTime, metadata.startTime, metadata.endTime));
  const selectedOrbit = selectedId ? satelliteInfo(selectedId).orbit : "不明";
  const modeExplanation = viewMode === "fixed"
    ? selectedOrbit === "GEO"
      ? "地球と一緒に回る視点。GEOは赤道上のほぼ同じ場所に留まります。"
      : "地球と一緒に回る視点。QZOの直下点は約1日で8の字を描きます。"
    : viewMode === "observer"
      ? "観測地点から見上げた空です。中心が真上、外周が地平線です。"
      : "地球の自転から離れた視点。8の字ではなく、宇宙空間の1周軌道を見ます。";

  return (
    <main className="app-shell">
      <header className="app-header">
        <div><p className="eyebrow">QUASI-ZENITH SATELLITE SYSTEM</p><h1>QChan <span>Orbit Viewer</span></h1></div>
        <div className={`load-state load-state--${state}`}><span aria-hidden="true" />{state === "loading" ? "読込中" : state === "ready" ? metadata?.isDemo ? "FICTIONAL DEMO" : "LOCAL DATA READY" : "DATA ERROR"}</div>
      </header>

      <section className={`notice${metadata?.isDemo ? " notice--demo" : ""}`}>
        {metadata?.isDemo
          ? "架空のデモデータです。実際のみちびき・QZSSの衛星位置や運用状態を表すものではありません。"
          : "公開軌道データをローカルで可視化しています。リアルタイムの衛星テレメトリではありません。"}
      </section>

      <section className="workspace">
        <aside className="left-panel">
          <div className="control-tabs" role="tablist" aria-label="表示操作">
            <button type="button" role="tab" aria-selected={controlTab === "satellites"} className={controlTab === "satellites" ? "active" : ""} onClick={() => setControlTab("satellites")}>衛星</button>
            <button type="button" role="tab" aria-selected={controlTab === "display"} className={controlTab === "display" ? "active" : ""} onClick={() => setControlTab("display")}>表示</button>
            <button type="button" role="tab" aria-selected={controlTab === "observer"} className={controlTab === "observer" ? "active" : ""} onClick={() => setControlTab("observer")}>観測地点</button>
          </div>
          <div className="control-tab-content" role="tabpanel">
            {controlTab === "satellites" && <SatelliteList ids={metadata?.satelliteIds ?? EMPTY_IDS} selectedId={selectedId} hiddenIds={hiddenIds} onSelect={setSelectedId} onToggle={toggleSatellite} onSetAllVisible={setAllVisible} />}
            {controlTab === "display" && <LayerControls value={layers} imageryMode={imageryMode} onChange={setLayers} onImageryModeChange={setImageryMode} />}
            {controlTab === "observer" && <ObserverPanel value={observer} satelliteId={selectedId} passes={passes} isDemo={Boolean(metadata?.isDemo)} timeZone={timeZone} onChange={setObserver} onShowLocation={(location) => globeRef.current?.flyToObserver(location)} />}
          </div>
        </aside>

        <div className="globe-panel">
          <Globe
            ref={globeRef}
            satelliteIds={metadata?.satelliteIds ?? EMPTY_IDS}
            selectedId={selectedId}
            hiddenIds={hiddenIds}
            layers={layers}
            viewMode={viewMode}
            sampleIntervalSeconds={metadata?.sampleIntervalSeconds ?? 900}
            imageryMode={imageryMode}
            observer={observer}
            onReady={ready}
            onError={fail}
            onSelect={setSelectedId}
            onSnapshot={setSnapshot}
            onTimeChange={handleTimeChange}
            onPasses={setPasses}
            onOrbitSamples={setOrbitSamples}
            selectedHighlightId={selectedId}
            initialSpeed={speed}
          />
          {viewMode === "observer" && <SkyPlot satelliteId={selectedId} samples={orbitSamples} snapshot={snapshot} observer={observer} />}
          <div className="learning-mode">
            <div className="learning-mode-buttons" aria-label="みちびきの見方">
              <button type="button" className={viewMode === "fixed" ? "active" : ""} aria-pressed={viewMode === "fixed"} onClick={() => changeViewMode("fixed")}><strong>地図で見る</strong><span>{selectedOrbit === "GEO" ? "静止点" : "8の字"}</span></button>
              <button type="button" className={viewMode === "observer" ? "active" : ""} aria-pressed={viewMode === "observer"} onClick={() => changeViewMode("observer")}><strong>地上から見る</strong><span>方位・仰角</span></button>
              <button type="button" className={viewMode === "inertial" ? "active" : ""} aria-pressed={viewMode === "inertial"} onClick={() => changeViewMode("inertial")}><strong>宇宙で見る</strong><span>1周軌道</span></button>
            </div>
            <p>{modeExplanation}</p>
          </div>
          {viewMode !== "observer" && <button type="button" className="view-reset" onClick={() => globeRef.current?.resetCamera()}>
            {viewMode === "fixed" ? "2D表示をリセット" : "3D表示をリセット"}
          </button>}
          <div className="coordinate-badge">{viewMode === "fixed" ? "JGS · ECEF / FIXED" : viewMode === "observer" ? "TOPOCENTRIC · AZ / EL" : "JGS ECEF → ICRF / INERTIAL"}</div>
          {state === "error" && <div className="error-card" role="alert"><strong>ローカル軌道データが見つかりません</strong><p>{error}</p><code>.venv/bin/python scripts/fetch_sp3.py</code><code>.venv/bin/python scripts/sp3_to_czml.py data/qzuXXXXD_HH.sp3</code></div>}
        </div>

        <aside className="data-panel">
          <div className="detail-tabs" role="tablist" aria-label="詳細情報">
            <button type="button" role="tab" aria-selected={detailTab === "satellite"} className={detailTab === "satellite" ? "active" : ""} onClick={() => setDetailTab("satellite")}>衛星情報</button>
            <button type="button" role="tab" aria-selected={detailTab === "data"} className={detailTab === "data" ? "active" : ""} onClick={() => setDetailTab("data")}>データ情報</button>
          </div>
          <div className="detail-tab-content" role="tabpanel">
            {detailTab === "satellite" ? (
              <SatelliteDetail snapshot={snapshot} timeZone={timeZone} onFlyTo={() => globeRef.current?.flyToSelected()} />
            ) : (
              <>
                <div className="data-status-section"><p className="panel-label">DATA STATUS</p><DataStatus metadata={metadata} /></div>
                <div className="legend"><span><i className="observed" />観測に基づく推定軌道</span><span><i className="predicted" />予測軌道</span></div>
              </>
            )}
          </div>
        </aside>

        <TimeControls
          currentTime={currentTime} playing={playing} speed={speed} timeZone={timeZone} inRange={inRange}
          onPlayToggle={togglePlaying} onSpeedChange={changeSpeed}
          onGoStart={() => globeRef.current?.goToStart()} onGoNow={() => globeRef.current?.goToNow()}
          onPlayOneDay={() => { setPlaying(true); setSpeed(3600); globeRef.current?.playOneDay(); }}
          onTimeZoneChange={setTimeZone}
        />
      </section>
    </main>
  );
}

