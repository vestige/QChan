"""GNSS 時刻変換。うるう秒履歴は呼び出し側から注入する。"""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path


@dataclass(frozen=True)
class LeapSecond:
    effective_utc: datetime
    gps_minus_utc: int


def load_leap_seconds(path: Path) -> tuple[LeapSecond, ...]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    entries = tuple(
        LeapSecond(
            effective_utc=datetime.fromisoformat(item["effective_utc"].replace("Z", "+00:00")),
            gps_minus_utc=int(item["gps_minus_utc"]),
        )
        for item in raw["entries"]
    )
    if not entries or tuple(sorted(entries, key=lambda item: item.effective_utc)) != entries:
        raise ValueError("うるう秒テーブルが空または未整列です")
    return entries


def qzs_to_utc(qzs: datetime, leap_seconds: tuple[LeapSecond, ...]) -> datetime:
    """QZS（MVPではGPST相当）をUTCへ変換する。"""

    if qzs.tzinfo is not None:
        raise ValueError("QZS日時はnaive datetimeで指定してください")
    qzs_as_utc = qzs.replace(tzinfo=UTC)
    applicable: LeapSecond | None = None
    for entry in leap_seconds:
        # 発効UTCをGPS側へ移した境界と比較する。
        if qzs_as_utc >= entry.effective_utc + timedelta(seconds=entry.gps_minus_utc):
            applicable = entry
        else:
            break
    if applicable is None:
        raise ValueError("うるう秒テーブルの対応期間外です")
    return qzs_as_utc - timedelta(seconds=applicable.gps_minus_utc)

