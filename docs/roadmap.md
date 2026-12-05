# ロードマップ

## Phase 0: 技術調査（完了）

- リポジトリ、remote、MIT License、ブランチ方針を確認。
- QZSS API から最新 QZU SP3 を実取得して形式・期間・ID・予測フラグを確認。
- JGS/QZS、衛星 ID、Cesium/Vite/Pages 構成を調査。
- 再配布・加工公開の許諾が未確認という公開上の blocker を特定。

## Phase 1: データ処理（完了）

1. ✅ 架空の SP3-c fixture と parser テスト。
2. ✅ 固定カラム parser、検証、欠損・重複処理。
3. ✅ うるう秒データを用いた QZS→UTC と km→m。
4. ✅ CZML/metadata の生成と観測/予測区間分割テスト。
5. ✅ timeout/retry/atomic write を備えた取得 CLI。
6. ✅ 実データの欠損区間と異常値に対する追加検証。
7. ✅ CLIの取得失敗をHTTPモックでテスト。

完了条件は、ネットワークなしの pytest が全件成功し、ローカルで取得した実ファイルを CZML に変換・検証できること。実データ成果物はコミットしない。

### Phase 1 ふりかえり

標準ライブラリ中心で取得から変換までを分離でき、CI相当のテストは外部APIなしで完結した。実ファイルによる探索確認では、5衛星・960位置を観測/予測境界で分割したCZMLへ変換できた。今後の注意点は、IERSのうるう秒情報をデータ取得前に確認することと、表示段階で短い区間・欠損区間を外挿しないことである。

## Phase 2: 最小限の可視化（完了）

- ✅ React 19、TypeScript 7、Vite 8、CesiumJSを固定バージョンで導入。
- ✅ ionトークン不要のNatural Earth IIと楕円体地球。
- ✅ ローカルCZMLの衛星位置、ラベル、軌道を表示。
- ✅ 観測区間を実線、予測区間を破線で表示。
- ✅ Cesium標準のAnimationとTimelineを表示。
- ✅ `/QChan/` baseとCesium Workers/Assets/Widgets/ThirdPartyをビルド。
- ✅ データ未生成時のローカル手順を画面に表示。
- ✅ Chromeで実データ5衛星の探索的表示確認。

### Phase 2 ふりかえり

最新の `vite-plugin-static-copy` はコピー元のディレクトリ階層を保持するため、公式例をそのまま使うと静的アセットが深いパスへ配置された。`stripBase` と末尾スラッシュ付き `CESIUM_BASE_URL` で、開発・本番の双方を同じ構造に揃えた。Cesium本体のバンドルは大きいため警告が出るが、MVPでは動作の単純さを優先し、遅延ロード最適化は利用上の問題が確認されてから行う。

## Phase 3〜4

- Phase 3: 衛星一覧・詳細・地上軌跡・時間/レイヤー操作。
- Phase 4: CI。Pagesへ実データを公開せず、必要なら架空デモだけを別途検討する。

## MVP 後

ECI、観測地点、AOS/LOS、RINEX、他 GNSS、TLE/SGP4、Yamcs は MVP に含めない。

