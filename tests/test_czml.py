from datetime import UTC, datetime
from pathlib import Path

from scripts.czml import build_czml, build_metadata
from scripts.sp3 import parse_sp3
from scripts.time_systems import load_leap_seconds


FIXTURE = Path("tests/fixtures/fictional_qzss.sp3")
LEAPS = load_leap_seconds(Path("config/leap-seconds.json"))


def test_builds_fixed_czml_and_splits_prediction_boundary() -> None:
    data = parse_sp3(FIXTURE.read_text(encoding="ascii"))
    czml = build_czml(data, LEAPS)

    assert czml[0]["id"] == "document"
    j02 = [packet for packet in czml if packet.get("name") == "J02"]
    assert len(j02) == 2
    assert j02[0]["properties"]["predicted"] is False
    assert j02[1]["properties"]["predicted"] is True
    assert j02[0]["position"]["cartesian"][-3:] == j02[1]["position"]["cartesian"][1:4]
    assert "polylineDash" in j02[1]["path"]["material"]
    assert j02[0]["position"]["referenceFrame"] == "FIXED"
    assert j02[0]["position"]["cartesian"][1] == 40_000_000


def test_builds_metadata() -> None:
    data = parse_sp3(FIXTURE.read_text(encoding="ascii"))
    metadata = build_metadata(
        data,
        LEAPS,
        fetched_at=datetime(2024, 1, 2, tzinfo=UTC),
        source_url="https://example.invalid/fictional",
        source_filename="fictional_qzss.sp3",
    )

    assert metadata["satelliteIds"] == ["J02", "J07"]
    assert metadata["coordinateSystem"] == "JGS"
    assert metadata["containsPredictedData"] is True
    assert metadata["isDemo"] is False

