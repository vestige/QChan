from scripts.generate_demo_sp3 import SAMPLE_COUNT, build_demo_sp3
from scripts.sp3 import parse_sp3


def test_generates_full_day_fictional_orbits() -> None:
    data = parse_sp3(build_demo_sp3())

    assert data.header.declared_epochs == SAMPLE_COUNT
    assert len(data.positions) == SAMPLE_COUNT * 2
    assert {position.satellite_id for position in data.positions} == {"J02", "J07"}
    assert data.positions[-1].predicted is True
    assert (data.positions[-1].epoch - data.positions[0].epoch).total_seconds() == 86_400
