#!/usr/bin/env python3
"""GitHub Pages用の架空QZSS軌道をSP3形式で生成する。"""

from __future__ import annotations

import argparse
from datetime import datetime, timedelta
import math
from pathlib import Path


SIDEREAL_DAY_SECONDS = 86_164.0905
SAMPLES_PER_DAY = 96
SAMPLE_COUNT = 101
INTERVAL_SECONDS = SIDEREAL_DAY_SECONDS / SAMPLES_PER_DAY
ORBIT_RADIUS_KM = 42_164.0
INCLINATION_RAD = math.radians(43.0)
ASCENDING_NODE_RAD = math.radians(135.0)
GEO_LONGITUDE_RAD = math.radians(135.0)


def _position_line(satellite_id: str, x_km: float, y_km: float, z_km: float, predicted: bool) -> str:
    line = f"P{satellite_id}{x_km:14.6f}{y_km:14.6f}{z_km:14.6f}{0.0:14.6f}"
    return line.ljust(79) + ("P" if predicted else " ")


def _qzo_ecef(phase: float) -> tuple[float, float, float]:
    """24時間周期の傾斜・離心した架空軌道をECEFへ変換する。"""

    radius = ORBIT_RADIUS_KM * (1.0 - 0.08 * math.cos(phase))
    cos_u, sin_u = math.cos(phase), math.sin(phase)
    cos_o, sin_o = math.cos(ASCENDING_NODE_RAD), math.sin(ASCENDING_NODE_RAD)
    cos_i, sin_i = math.cos(INCLINATION_RAD), math.sin(INCLINATION_RAD)
    inertial_x = radius * (cos_o * cos_u - sin_o * sin_u * cos_i)
    inertial_y = radius * (sin_o * cos_u + cos_o * sin_u * cos_i)
    inertial_z = radius * sin_u * sin_i

    cos_r, sin_r = math.cos(phase), math.sin(phase)
    return (
        cos_r * inertial_x + sin_r * inertial_y,
        -sin_r * inertial_x + cos_r * inertial_y,
        inertial_z,
    )


def build_demo_sp3() -> str:
    start = datetime(2024, 1, 1)
    lines = [
        f"#cP2024  1  1  0  0  0.00000000{SAMPLE_COUNT:7d} ORBIT   JGS FIT  QSS",
        f"## 2295  86400.00000000{INTERVAL_SECONDS:14.8f} 60310 0.0000000000000",
        "+    2   J02J07  0  0  0  0  0  0  0  0  0  0  0  0  0  0  0",
        "%c M  cc QZS ccc cccc cccc cccc cccc ccccc ccccc ccccc ccccc",
        "/* FICTIONAL PUBLIC DEMO - NOT REAL SATELLITE POSITIONS",
    ]
    geo_x = ORBIT_RADIUS_KM * math.cos(GEO_LONGITUDE_RAD)
    geo_y = ORBIT_RADIUS_KM * math.sin(GEO_LONGITUDE_RAD)

    for index in range(SAMPLE_COUNT):
        epoch = start + timedelta(seconds=index * INTERVAL_SECONDS)
        phase = math.tau * index / SAMPLES_PER_DAY
        predicted = index > SAMPLES_PER_DAY
        qzo_x, qzo_y, qzo_z = _qzo_ecef(phase)
        seconds = epoch.second + epoch.microsecond / 1_000_000
        lines.append(f"*  {epoch.year:4d} {epoch.month:2d} {epoch.day:2d} {epoch.hour:2d} {epoch.minute:2d} {seconds:11.8f}")
        lines.append(_position_line("J02", qzo_x, qzo_y, qzo_z, predicted))
        lines.append(_position_line("J07", geo_x, geo_y, 0.1, predicted))
    lines.append("EOF")
    return "\n".join(lines) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(description="架空の公開デモ用SP3を生成します")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(build_demo_sp3(), encoding="ascii")


if __name__ == "__main__":
    main()
