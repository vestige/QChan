# QChan

QChan は、準天頂衛星システム「みちびき」(QZSS) の公開軌道データをローカル環境で可視化する、個人の学習・実験用プロジェクトです。

Phase 4まで完了し、ローカル取得した実データを日本上空のスカイプロット、2D地図、CesiumJSの3D地球で確認・操作できます。

## データの扱い

QZSS API は非商用目的で利用します。実際の SP3 と、それから生成した CZML/metadata はGitへコミットせず、GitHub Pagesにも公開しません。各利用者が自分のPCで取得・変換する構成です。公式の[API利用条件](https://sys.qzss.go.jp/dod/api.html)と[免責条項](https://sys.qzss.go.jp/dod/api/agree.html)を確認してください。

リポジトリ内の `tests/fixtures/fictional_qzss.sp3` はテスト専用の架空データであり、実際の衛星位置ではありません。

## 必要な環境

- Python 3.12.15
- Node.js 24.23.0 LTS

asdfを使う場合、`.tool-versions`からPythonを選択できます。

## セットアップとテスト

```sh
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m pytest
```

## ローカルデータの取得

APIを利用すると、非商用制限および免責条項へ同意したものとみなされます。

```sh
.venv/bin/python scripts/fetch_sp3.py
```

最新のQZU SP3が、Git管理対象外の `data/` に保存されます。タイムアウトや取得・形式検証に失敗した場合、未完成ファイルは残しません。

## CZMLへの変換

```sh
.venv/bin/python scripts/sp3_to_czml.py data/qzuXXXXD_HH.sp3
```

Git管理対象外の `public/data/qzss.czml` と `public/data/metadata.json` が生成されます。QZSからUTCへの変換には、`config/leap-seconds.json` のデータを使用します。データ取得前には、その表の確認日とIERS Bulletin Cの最新情報を確認してください。

## 軌道表示

データ変換後に開発サーバーを起動します。

```sh
npm ci
npm run dev
```

表示されたローカルURLをブラウザで開いてください。Cesium ionのトークンや外部APIキーは不要です。地球画像にはCesiumJS同梱のNatural Earth IIを、地形には滑らかなWGS84楕円体を使用します。

衛星一覧のチェックボックスで表示する機体を選び、表示数を確認できます。「地球固定」の既定表示は、東京駅付近から空を見上げたスカイプロットです。中心が天頂、外周が地平線で、QZOが日本の高い空に長く滞在する動きと、GEOのJ07・J08が南の空のほぼ同じ位置に留まる違いを確認できます。「地上軌跡」へ切り替えると、アジア太平洋の2D地図でQZOの8の字軌跡と衛星直下点を確認できます。

「慣性」では3D地球上にICRFへ変換した周回軌道を表示します。モード切替時に適したレイヤー構成へ切り替わり、その後は軌道線・地上軌跡・衛星直下点・衛星から直下点への線を個別に変更できます。「この衛星を追尾」は、2Dでは衛星直下点、3Dでは衛星本体をカメラで追います。「地球全体」で追尾を解除できます。画面下部では再生、一時停止、開始時刻・現在時刻への移動、速度変更、UTC/JST切替ができます。

一覧に出る衛星は取得したSP3に含まれる機体だけです。現在の標本にJ01・J05・J06がないのは表示側の欠落ではありません。J01（初号機）は運用終了済みで、J05・J06はこのQZU標本に収録されていません。衛星IDは入力データから動的に読み取ります。

入力データと詳細欄はJGSの地球固定座標 (ECEF/FIXED) です。慣性表示は各時刻のECEF座標をCesiumの地球姿勢モデルでICRFへ変換した表示用データです。表示する緯度・経度・楕円体高は、元のECEF座標からWGS84楕円体を使って算出します。

## フロントエンドの検証

```sh
npm run typecheck
npm test
npm run build
```

本番ビルドではGitHub Pagesのリポジトリパスを想定して `base: /QChan/` を使用しますが、実データは成果物へ含めて公開しないでください。

## CI

GitHub Actionsは、外部QZSS APIへ接続せずにPythonテスト、TypeScript型検査、フロントエンドテスト、データなしの本番ビルドを実行します。さらに、架空のテストfixtureを除くSP3、CZML、`data/`、`public/data/` がGitで追跡されていないことを検査します。Pagesへのデプロイ処理は含みません。

## ドキュメント

- [データソース調査](docs/data-source.md)
- [座標系と時刻系](docs/coordinate-systems.md)
- [アーキテクチャ](docs/architecture.md)
- [ロードマップ](docs/roadmap.md)

## ライセンス

QChanの自作ソースコードは [MIT License](LICENSE) です。QZSS公開データ、そこから生成したCZML、第三者データには適用されません。

