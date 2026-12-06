"""解析済み SP3 から CZML とメタデータを生成する。"""

from __future__ import annotations

from collections import defaultdict
from dataclasses import replace
from datetime import datetime
from typing import Any

from scripts.sp3 import Position, Sp3Data
from scripts.time_systems import LeapSecond, qzs_to_utc


COLORS = (
    (80, 200, 255, 255),
    (255, 176, 70, 255),
    (130, 230, 130, 255),
    (225, 115, 255, 255),
    (255, 105, 120, 255),
)


def _iso(value: datetime) -> str:
    return value.isoformat(timespec="microseconds").replace(".000000+00:00", "Z").replace("+00:00", "Z")


def _segments(records: list[Position], interval: float) -> list[list[Position]]:
    result: list[list[Position]] = []
    for record in records:
        prediction_boundary = bool(result and record.predicted != result[-1][-1].predicted)
        if prediction_boundary:
            boundary = replace(result[-1][-1], predicted=record.predicted)
            result.append([boundary, record])
        elif (
            not result
            or (record.epoch - result[-1][-1].epoch).total_seconds() > interval * 1.5
        ):
            result.append([record])
        else:
            result[-1].append(record)
    return result


def build_czml(data: Sp3Data, leap_seconds: tuple[LeapSecond, ...]) -> list[dict[str, Any]]:
    grouped: dict[str, list[Position]] = defaultdict(list)
    for position in data.positions:
        grouped[position.satellite_id].append(position)
    for records in grouped.values():
        records.sort(key=lambda item: item.epoch)

    start = min(qzs_to_utc(item.epoch, leap_seconds) for item in data.positions)
    end = max(qzs_to_utc(item.epoch, leap_seconds) for item in data.positions)
    interval = f"{_iso(start)}/{_iso(end)}"
    packets: list[dict[str, Any]] = [
        {
            "id": "document",
            "name": "QChan QZSS orbit",
            "version": "1.0",
            "clock": {
                "interval": interval,
                "currentTime": _iso(start),
                "multiplier": 60,
                "range": "CLAMPED",
                "step": "SYSTEM_CLOCK_MULTIPLIER",
            },
        }
    ]

    for color_index, satellite_id in enumerate(sorted(grouped)):
        color = list(COLORS[color_index % len(COLORS)])
        satellite_segments = _segments(grouped[satellite_id], data.header.interval_seconds)
        for segment_index, records in enumerate(satellite_segments):
            segment_start = qzs_to_utc(records[0].epoch, leap_seconds)
            segment_end = qzs_to_utc(records[-1].epoch, leap_seconds)
            epoch = segment_start
            cartesian: list[float] = []
            for record in records:
                offset = (qzs_to_utc(record.epoch, leap_seconds) - epoch).total_seconds()
                cartesian.extend((offset, record.x_m, record.y_m, record.z_m))
            packet_id = satellite_id if segment_index == 0 else f"{satellite_id}-{segment_index}"
            path_material = (
                {
                    "polylineDash": {
                        "color": {"rgba": color},
                        "gapColor": {"rgba": [0, 0, 0, 0]},
                        "dashLength": 16,
                    }
                }
                if records[0].predicted
                else {"solidColor": {"color": {"rgba": color}}}
            )
            packets.append(
                {
                    "id": packet_id,
                    "name": satellite_id,
                    "availability": f"{_iso(segment_start)}/{_iso(segment_end)}",
                    "properties": {"satelliteId": satellite_id, "predicted": records[0].predicted},
                    "position": {
                        "epoch": _iso(epoch),
                        "referenceFrame": "FIXED",
                        "cartesian": cartesian,
                        "interpolationAlgorithm": "LAGRANGE",
                        "interpolationDegree": min(5, max(1, len(records) - 1)),
                    },
                    "point": {"pixelSize": 9, "color": {"rgba": color}},
                    "label": {"text": satellite_id, "fillColor": {"rgba": color}},
                    "path": {"show": True, "width": 2, "material": path_material},
                }
            )
    return packets


def build_metadata(
    data: Sp3Data,
    leap_seconds: tuple[LeapSecond, ...],
    *,
    fetched_at: datetime,
    source_url: str,
    source_filename: str,
) -> dict[str, Any]:
    start = min(qzs_to_utc(item.epoch, leap_seconds) for item in data.positions)
    end = max(qzs_to_utc(item.epoch, leap_seconds) for item in data.positions)
    return {
        "schemaVersion": "1.0",
        "isDemo": False,
        "fetchedAt": _iso(fetched_at),
        "provider": "内閣府・準天頂衛星システムサービス株式会社 (QSS)",
        "sourceUrl": source_url,
        "sourceFilename": source_filename,
        "orbitProduct": "QZU Ultra Rapid Orbit",
        "startTime": _iso(start),
        "endTime": _iso(end),
        "sampleIntervalSeconds": data.header.interval_seconds,
        "satelliteIds": sorted({item.satellite_id for item in data.positions}),
        "coordinateSystem": data.header.coordinate_system,
        "sourceTimeSystem": data.header.time_system,
        "outputTimeSystem": "UTC",
        "containsPredictedData": any(item.predicted for item in data.positions),
        "usageTerms": "https://sys.qzss.go.jp/dod/api/agree.html",
    }

