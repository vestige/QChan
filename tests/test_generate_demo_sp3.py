import pytest

from scripts.generate_demo_sp3 import SAMPLE_COUNT, SAMPLES_PER_DAY, SIDEREAL_DAY_SECONDS, build_demo_sp3
from scripts.sp3 import parse_sp3


def test_generates_full_day_fictional_orbits() -> None:
    data = parse_sp3(build_demo_sp3())

    assert data.header.declared_epochs == SAMPLE_COUNT
    assert len(data.positions) == SAMPLE_COUNT * 2
    assert {position.satellite_id for position in data.positions} == {"J02", "J07"}
    j02 = [position for position in data.positions if position.satellite_id == "J02"]
    assert j02[SAMPLES_PER_DAY].predicted is False
    assert j02[SAMPLES_PER_DAY + 1].predicted is True
    assert (j02[SAMPLES_PER_DAY].epoch - j02[0].epoch).total_seconds() == pytest.approx(SIDEREAL_DAY_SECONDS, abs=1e-5)
    assert (data.positions[-1].epoch - data.positions[0].epoch).total_seconds() > SIDEREAL_DAY_SECONDS
