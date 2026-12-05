import { useCallback, useEffect, useState } from "react";

import { DataStatus } from "./components/DataStatus";
import { Globe } from "./components/Globe";
import { loadMetadata } from "./lib/data";
import type { QzssMetadata } from "./types/data";
import "./App.css";

type LoadState = "loading" | "ready" | "error";

export default function App() {
  const [metadata, setMetadata] = useState<QzssMetadata | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");

  const fail = useCallback((message: string) => {
    setError(message);
    setState("error");
  }, []);
  const ready = useCallback(() => setState("ready"), []);

  useEffect(() => {
    void loadMetadata().then(setMetadata).catch((reason: unknown) => {
      fail(reason instanceof Error ? reason.message : "メタデータの読み込みに失敗しました");
    });
  }, [fail]);

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">QUASI-ZENITH SATELLITE SYSTEM</p>
          <h1>QChan <span>Orbit Viewer</span></h1>
        </div>
        <div className={`load-state load-state--${state}`}>
          <span aria-hidden="true" />
          {state === "loading" ? "読込中" : state === "ready" ? "LOCAL DATA READY" : "DATA ERROR"}
        </div>
      </header>

      <section className="notice">
        公開軌道データをローカルで可視化しています。リアルタイムの衛星テレメトリではありません。
      </section>

      <section className="workspace">
        <div className="globe-panel">
          <Globe onReady={ready} onError={fail} />
          <div className="coordinate-badge">JGS · ECEF / FIXED</div>
          {state === "error" && (
            <div className="error-card" role="alert">
              <strong>ローカル軌道データが見つかりません</strong>
              <p>{error}</p>
              <code>.venv/bin/python scripts/fetch_sp3.py</code>
              <code>.venv/bin/python scripts/sp3_to_czml.py data/qzuXXXXD_HH.sp3</code>
            </div>
          )}
        </div>

        <aside className="data-panel">
          <p className="panel-label">DATA STATUS</p>
          <h2>軌道データ</h2>
          <DataStatus metadata={metadata} />
          <div className="legend">
            <span><i className="observed" />観測に基づく推定軌道</span>
            <span><i className="predicted" />予測軌道</span>
          </div>
          <p className="panel-footnote">時間操作は地球表示下部のAnimation / Timelineを使用してください。</p>
        </aside>
      </section>
    </main>
  );
}

