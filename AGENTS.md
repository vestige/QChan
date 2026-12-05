# QChan 開発ガイド

QChan は QZSS の公開精密軌道を学習目的で可視化する、バックエンド不要の React/TypeScript/CesiumJS アプリである。データ処理は Python、テストは pytest/Vitest とする。実データは利用者のPCだけで取得・変換・表示し、GitHub Pagesへ公開しない。

## 不変条件

- Cesium ion、API キー、有料サービス、ログイン、常設バックエンドを必要としない。
- `LICENSE` を維持する。QZSS データと派生成果物は QChan の MIT 対象に含めない。
- 再配布許諾を確認するまで実 SP3/CZML/metadata を commit・deploy しない。
- 架空データを実データとして表示しない。fixture には架空である旨を記す。
- ECEF と ECI を混同せず、MVP は ECEF (`FIXED`) と明示する。
- QZS→UTC の差を固定値で埋め込まない。
- main へ直接実装、force push、無断 push/PR/merge/Pages 設定変更をしない。

## 設計・実装

取得、SP3 解析、座標/時刻変換、CZML 生成、Cesium 描画を分離する。WebGL に依存しない計算は純粋関数としてテストする。YAGNI/KISS を優先し、入力に存在する衛星やエポック数を固定しない。

データ仕様と法的判断は [docs/data-source.md](docs/data-source.md)、座標・時刻は [docs/coordinate-systems.md](docs/coordinate-systems.md)、全体設計は [docs/architecture.md](docs/architecture.md) を参照する。

## テスト（導入後）

```sh
python -m pytest
npm test -- --run
npm run typecheck
npm run build
```

変更に最も近いテストから実行し、未実行のテストを成功と報告しない。外部 API は CI の必須条件にしない。

## Git

意味のある小単位で commit し、テスト通過状態を保つ。ユーザーの既存変更を保持し、リモート操作前に確認を得る。

