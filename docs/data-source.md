# QZSS 軌道データ調査

最終確認日: 2026-12-05

## 結論

MVP の入力には、内閣府・準天頂衛星システムサービス株式会社 (QSS) が公開する QZU（超速報暦）の SP3 を使用できる。ただし、公開ページと免責条項からは、元データまたは変換後データを第三者へ再配布・公開できるという明示的な許諾を確認できなかった。この確認が取れるまで、実 SP3、実データ由来の CZML、metadata.json はリポジトリおよび GitHub Pages に含めない。

API は非商用目的に限定される。QChan を非商用の学習・実験用 OSS として運用する前提を README 等にも明示し、用途が変わる場合は再確認する。

## 公式情報源

- [Application Programming Interface](https://sys.qzss.go.jp/dod/api.html)
- [超速報暦](https://sys.qzss.go.jp/dod/archives/pnt_detail/ultrarapidp.html)
- [公開アーカイブデータの免責条項](https://sys.qzss.go.jp/dod/api/agree.html)
- [測位サービスの座標系](https://qzss.go.jp/en/technical/dod/pnt/coordinate-system.html)
- [測位衛星一覧](https://qzss.go.jp/technical/satellites/index.html)
- [SP3-d 仕様（IGS、SP3-c を包含）](https://files.igs.org/pub/data/format/sp3d.pdf)

## API

認証や API キーは不要で、HTTPS の GET を使用する。検索結果は XML、取得結果は `application/octet-stream` である。`id` を省略すると最新ファイルを取得できる。

| 操作 | URL |
| --- | --- |
| QZU 軌道検索 | `https://sys.qzss.go.jp/dod/api/search/ultra-rapid-sp3` |
| QZU 軌道取得 | `https://sys.qzss.go.jp/dod/api/get/ultra-rapid-sp3` |

検索には公開日時または GPS week/week second の範囲を任意指定できる。API は利用回数を現在制限していないが、予告なく制限・変更され得る。ブラウザから直接呼ばず、ローカル処理または GitHub Actions から節度ある頻度で取得する。

## QZU の公開仕様

| 項目 | 仕様 |
| --- | --- |
| 内容 | GPS と QZSS の軌道・時計（オフライン解析結果） |
| 形式 | SP3-c |
| ファイル名 | `qzuWWWWD_HH.sp3` |
| 更新 | 05:00、11:00、17:00、23:00 GPST |
| 公開遅延 | 約5時間 |
| 軌道間隔 | 15分 |
| 収録期間 | 観測24時間 + 予測24時間 |
| 圧縮 | API から取得した実ファイルは非圧縮 ASCII。HTTP の `Content-Disposition` も `.sp3` |
| 時刻系 | `QZS`。公式説明では GPST と数 ns の差で同一 |
| 座標系 | `JGS`。地球重心原点の地球固定直交座標系 (ECEF) |
| 位置単位 | km（SP3 Position Record） |

予測位置は Position Record の column 80 の `P` で識別する。時計の予測フラグは column 76 であり、混同しない。SP3 自体は QZS/GPS と UTC の差やうるう秒表を持たないため、変換処理には更新可能で出典を持つうるう秒データが別途必要になる。

## 2026-12-05 の取得確認

API の `id` を省略して実際に取得し、作業用一時ディレクトリだけで解析した。ファイルはリポジトリに保存していない。

| 項目 | 確認値 |
| --- | --- |
| ファイル名 | `qzu24476_00.sp3` |
| HTTP status | 200 |
| サイズ | 536,258 bytes |
| ファイル種別 | ASCII text（非圧縮） |
| ヘッダー | `#cP`（SP3-c、Position） |
| 生成日時コメント | 2026-12-05 04:01:38 UTC |
| データ期間 | 2026-12-04 00:00:00〜2026-12-05 23:45:00 QZS |
| エポック | 192（15分間隔） |
| 座標系コード | `JGS` |
| 時刻系コード | `QZS` |
| 全衛星数 | 34（GPS 29、QZSS 5） |
| QZSS ID | `J02`, `J03`, `J04`, `J07`, `J08` |
| 予測開始 | 2026-12-05 00:00:00 QZS |
| QZSS各衛星 | 192位置、うち後半96位置が予測 |

この値は取得時点の標本であり、実装に衛星数や ID を固定しない。

## QZSS 衛星 ID

SP3 の `Jnn` は QZSS の衛星システム識別子で、`J01`〜`J10` は PRN 193〜202 に対応する。衛星名・軌道種別はファイル名や番号から推測せず、公式衛星一覧を別のバージョン管理された対応表にする。今回の ID は次のように対応する。

| SP3 ID | PRN | 衛星 | 軌道 |
| --- | ---: | --- | --- |
| J02 | 194 | QZS-2 | QZO |
| J03 | 195 | QZS-4 | QZO |
| J04 | 196 | QZS-1R | QZO |
| J07 | 199 | QZS-3 | GEO |
| J08 | 200 | QZS-6 | GEO |

QZSS 衛星は複数信号に別 PRN を使う場合がある。ここでは精密軌道 SP3 の衛星 ID に対応する測位信号 PRN を用いる。

## 利用条件と公開判断

確認できた条件は以下である。

- API は非商用目的に限る。
- 測位関連サービスと公開データは無償で利用できる。
- 正確性、完全性、継続性、特定目的適合性等は保証されず、提供停止・変更もあり得る。
- 利用により免責条項へ同意したものとみなされる。

一方、元 SP3 の複製・再配布、加工データの公衆送信、必要な表示・帰属条件を明示する条項は確認できなかった。「公開」「無償利用」は「再配布可能」と同義ではない。QSS に次を問い合わせ、回答を保存する必要がある。

1. GitHub Actions で取得した SP3 を変換した CZML を GitHub Pages で一般公開できるか。
2. 元 SP3 を含めず座標値を変換・抽出した場合も再配布に該当するか。
3. 必要なクレジット、免責文、利用目的の制限。
4. GitHub Pages 上のキャッシュおよび Actions artifact の保持が許されるか。

確認までは CI で架空の小さな fixture を使用する。利用者がローカルで API から取得・変換して表示する経路は実装可能だが、API の非商用制限と免責への同意を実行前に明示する。

## Phase 1 への引き継ぎ

- XML 検索と `Content-Disposition` を検証し、タイムアウト・指数バックオフ付きで取得する。
- ダウンロードは一時ファイルへ書き、`#cP`、`EOF`、エポック数、サイズを検証してから確定する。
- SP3-c の固定カラムを厳密に解析し、ゼロ座標や `999999.999999` 等の欠損値を除外する。
- `J` 系だけを抽出するが、衛星一覧は入力から動的に作る。
- JGS ECEF の km を m に変換し、CZML `referenceFrame: "FIXED"` とする。
- 予測フラグを保持し、観測/予測境界と欠損区間で availability/segment を分ける。
- QZS→UTC は固定秒を直書きせず、テスト可能なうるう秒テーブルをデータとして管理する。
- 再配布許諾が取れるまで、生成物の公開処理と scheduled deploy は無効にする。

