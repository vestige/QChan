# アーキテクチャ

## データフロー

```text
QZSS API --(SP3)--> Python取得・検証 --(records)--> 変換 --(CZML/JSON)--> 静的サイト
                                                                   |
                                                                   v
                                                        React + CesiumJS
```

ブラウザから QZSS API は呼ばない。個人利用では利用者のPCで取得・変換し、Webアプリは同じローカル開発サーバーから生成物を読む。実データを含む scheduled deploy は実装しない。開発・CI は架空の SP3 fixture で完結させる。

## 責務

- 取得層: HTTP、再試行、タイムアウト、レスポンスとファイル形式の検証。
- SP3 層: 固定カラムの構文解析と欠損・重複・予測フラグの保持。座標変換や UI を知らない。
- 変換層: QZS→UTC、km→m、区間分割、CZML と metadata の生成。
- 表示層: 静的成果物の読込、Cesium entity/layer、時間操作、選択状態。
- 純粋計算: 有効期間判定、ECEF→測地座標、地上軌跡。WebGL なしで単体テストする。

## Cesium ion を使わない構成

CesiumJS 本体は npm パッケージを使い、`Workers`、`Assets`、`Widgets`、`ThirdParty` を Vite ビルド時に同一オリジンへコピーする。Viewer では ion 由来の既定 base layer、geocoder、world terrain を使用せず、`EllipsoidTerrainProvider` と、ライセンス確認済みの同梱 Natural Earth II または画像なしの楕円体を使う。外部 API キーは不要である。

## GitHub Pages

- Vite `base` は本番 `/QChan/`、開発時 `/`。
- `CESIUM_BASE_URL` は本番 `/QChan/cesiumStatic`、開発時 `/cesiumStatic`。
- コピー先は常にビルド成果物内の `cesiumStatic` とし、`base` を二重に含めない。
- データ URL は文字列 `/data/...` ではなく `import.meta.env.BASE_URL` を基準に組み立てる。
- SPA ルーターは MVP では不要。これにより Pages の deep-link fallback を避ける。
- Actions は公式 Pages artifact/deploy actions を使い、`pages: write` と `id-token: write` は deploy job のみに付与する。

個人利用の現在方針ではPages deploy自体を実装しない。上記は将来、架空デモまたは公開許諾済みデータだけを配信する場合の制約である。

参考: [CesiumGS cesium-vite-example](https://github.com/CesiumGS/cesium-vite-example)

