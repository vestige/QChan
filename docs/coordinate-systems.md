# 座標系と時刻系

## JGS と Cesium FIXED

QZU SP3 ヘッダーの座標系コードは `JGS` (Japan satellite navigation Geodetic System) である。公式定義は、地球重心を原点、IERS Reference Pole を Z 軸、IERS Reference Meridian と赤道面の交点を X 軸とする右手系 ECEF である。ITRF との差は 95% で 2 cm 以内となるよう管理され、2023-11-09 以降の realization は ITRF2020 である。

Cesium の `FIXED` は地球固定座標を表すため、MVP では SP3 の XYZ を km から m に変換し `referenceFrame: "FIXED"` として扱う。これは衛星航法の学習表示に十分だが、「JGS と WGS84/Cesium の楕円体が数学的に完全同一」という意味ではない。cm 級の厳密用途は MVP の対象外である。

「地球固定」の既定表示は、東京駅付近（北緯35.6812度、東経139.7671度、楕円体高40 m）を観測点としたスカイプロットである。衛星と観測点のECEF差分を東・北・上（ENU）へ回転し、方位角と仰角を求める。図の中心を天頂、外周を地平線とすることで、QZOが日本の高い空に長く滞在する動きと、GEOが南の空のほぼ一点に留まる違いを直接比較できる。

副表示の「地上軌跡」ではアジア太平洋を中心とした2D地図上に、ECEF位置を楕円体表面へ投影した軌跡を表示する。QZOは8の字、GEOはほぼ一点として観察できる。衛星本体の高度付き軌道線は初期状態で隠し、現在位置は衛星ID付きの直下点として示す。衛星追尾時は高度方向ではなく直下点を地図中央に保つ。

## 慣性表示

「慣性」表示では3D地球を使用し、各サンプル時刻のJGS/ECEF位置をCesiumの地球姿勢モデルでICRFへ回転変換して、`INERTIAL` 参照フレームの表示用軌道を生成する。これにより、QZOとGEOを地球中心の周回軌道として観察・追尾できる。元のCZML、衛星詳細、緯度・経度、地上軌跡、直下点はECEFのまま保持する。

この変換はCesiumが同梱するEarth Orientation ParametersとIAU 2006 XYSデータを使用する。JGSとITRFのcm級の差を含む厳密な軌道解析を目的としたものではなく、座標系による見え方を比較する学習表示である。

## QZS、GPS、UTC、JST

QZU の時刻系は `QZS` で、公式説明では GPST と数 ns の差で同一である。SP3 の年月日時、GPS week、Modified Julian Day はすべてファイル指定の同じ時刻系として解釈する。

GPS/QZS はうるう秒を挿入しないが UTC は挿入する。SP3 は両者の差を収録しないので、UTC 変換には外部のうるう秒履歴が必要である。変換差をソースコードの定数として埋め込まず、出典・発効日を持つテーブルを入力にして、境界の前後をテストする。JST は変換済み UTC に `+09:00` を適用する。

## 地上軌跡

衛星の ECEF 座標を Cesium の WGS84 楕円体上の経度・緯度・楕円体高へ変換し、同じ経緯度の楕円体表面を直下点とする。日付変更線またぎ、データ欠損、観測/予測の境界では線分を分割し、長い誤補間を防ぐ。

## 東京上空スカイプロット

観測点の測地座標をWGS84楕円体上のECEFへ変換し、衛星との差分ベクトルをENUへ変換する。方位角は北を0度として東回り、仰角は地平線を0度、天頂を90度とする。地平線下の点は現在位置のマーカーから除外し、軌跡も地平線をまたぐ箇所で分割する。観測区間と予測区間は地上軌跡と同様に別線分として扱う。

## 参照資料

- [QZSS PNT 座標系](https://qzss.go.jp/en/technical/dod/pnt/coordinate-system.html)
- [QZU 超速報暦](https://sys.qzss.go.jp/dod/archives/pnt_detail/ultrarapidp.html)
- [IGS SP3-d 仕様](https://files.igs.org/pub/data/format/sp3d.pdf)

