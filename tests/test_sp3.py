from pathlib import Path

import pytest

from scripts.sp3 import Sp3Error, parse_sp3


FIXTURE = Path(__file__).parent / "fixtures" / "fictional_qzss.sp3"


def test_parses_header_positions_and_converts_km_to_m() -> None:
    data = parse_sp3(FIXTURE.read_text(encoding="ascii"))

    assert data.header.coordinate_system == "JGS"
    assert data.header.time_system == "QZS"
    assert data.header.interval_seconds == 900
    assert data.header.declared_epochs == 3
    assert data.header.satellite_ids == ("J02", "J07")
    assert len(data.positions) == 5  # 架空のゼロ座標1件は欠損として除外
    assert data.positions[0].x_m == 40_000_000
    assert data.positions[-1].predicted is True


def test_rejects_duplicate_satellite_epoch() -> None:
    text = FIXTURE.read_text(encoding="ascii")
    duplicated = text.replace(
        "PJ02  40000.000000   1000.000000   2000.000000      0.000000                  \n",
        "PJ02  40000.000000   1000.000000   2000.000000      0.000000                  \n" * 2,
    )

    with pytest.raises(Sp3Error, match="重複"):
        parse_sp3(duplicated)


@pytest.mark.parametrize("text", ["", "#dP invalid\nEOF", "#cP invalid"])
def test_rejects_invalid_file(text: str) -> None:
    with pytest.raises(Sp3Error):
        parse_sp3(text)

