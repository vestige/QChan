#!/usr/bin/env python3
"""ローカル SP3 を CZML/metadata に変換する。"""

from __future__ import annotations

import argparse
import json
from datetime import UTC, datetime
from pathlib import Path
import sys

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.czml import build_czml, build_metadata
from scripts.sp3 import load_sp3
from scripts.time_systems import load_leap_seconds

FICTIONAL_FIXTURES = {
    Path("tests/fixtures/fictional_qzss.sp3").resolve(),
    Path("demo/fictional_qzss.sp3").resolve(),
}


def main() -> None:
    parser = argparse.ArgumentParser(description="QZU SP3 をローカル表示用 CZML に変換します")
    parser.add_argument("input", type=Path)
    parser.add_argument("--output-dir", type=Path, default=Path("public/data"))
    parser.add_argument("--leap-seconds", type=Path, default=Path("config/leap-seconds.json"))
    parser.add_argument(
        "--fictional-demo",
        action="store_true",
        help="架空fixtureを公開デモ用メタデータとして出力します",
    )
    args = parser.parse_args()
    if args.fictional_demo and args.input.resolve() not in FICTIONAL_FIXTURES:
        parser.error("--fictional-demo はリポジトリ同梱の架空データにのみ使用できます")

    data = load_sp3(args.input)
    leap_seconds = load_leap_seconds(args.leap_seconds)
    args.output_dir.mkdir(parents=True, exist_ok=True)
    czml = build_czml(data, leap_seconds)
    metadata = build_metadata(
        data,
        leap_seconds,
        fetched_at=datetime.now(UTC),
        source_url="https://sys.qzss.go.jp/dod/api/get/ultra-rapid-sp3",
        source_filename=args.input.name,
    )
    if args.fictional_demo:
        metadata.update(
            isDemo=True,
            provider="QChan fictional demo",
            sourceUrl="",
            orbitProduct="架空軌道データ（実衛星位置ではありません）",
            usageTerms="",
        )
    (args.output_dir / "qzss.czml").write_text(json.dumps(czml, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (args.output_dir / "metadata.json").write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()

