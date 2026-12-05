# QChan

QChan は、準天頂衛星システム「みちびき」(QZSS) の公開軌道データをローカル環境で可視化する、個人の学習・実験用プロジェクトです。

現在は Phase 1（SP3データ処理）です。Web画面はまだ実装していません。

## データの扱い

QZSS API は非商用目的で利用します。実際の SP3 と、それから生成した CZML/metadata はGitへコミットせず、GitHub Pagesにも公開しません。各利用者が自分のPCで取得・変換する構成です。公式の[API利用条件](https://sys.qzss.go.jp/dod/api.html)と[免責条項](https://sys.qzss.go.jp/dod/api/agree.html)を確認してください。

リポジトリ内の `tests/fixtures/fictional_qzss.sp3` はテスト専用の架空データであり、実際の衛星位置ではありません。

## 必要な環境

- Python 3.12.15
- 将来のフロントエンド用Node.jsはPhase 2で固定予定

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

## ドキュメント

- [データソース調査](docs/data-source.md)
- [座標系と時刻系](docs/coordinate-systems.md)
- [アーキテクチャ](docs/architecture.md)
- [ロードマップ](docs/roadmap.md)

## ライセンス

QChanの自作ソースコードは [MIT License](LICENSE) です。QZSS公開データ、そこから生成したCZML、第三者データには適用されません。

