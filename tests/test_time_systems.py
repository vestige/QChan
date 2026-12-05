from datetime import UTC, datetime
from pathlib import Path

from scripts.time_systems import load_leap_seconds, qzs_to_utc


LEAPS = load_leap_seconds(Path("config/leap-seconds.json"))


def test_qzs_to_utc_uses_data_table() -> None:
    assert qzs_to_utc(datetime(2024, 1, 1, 0, 0, 18), LEAPS) == datetime(2024, 1, 1, tzinfo=UTC)


def test_qzs_to_utc_handles_leap_boundary() -> None:
    assert qzs_to_utc(datetime(2017, 1, 1, 0, 0, 16), LEAPS) == datetime(
        2016, 12, 31, 23, 59, 59, tzinfo=UTC
    )
    assert qzs_to_utc(datetime(2017, 1, 1, 0, 0, 18), LEAPS) == datetime(2017, 1, 1, tzinfo=UTC)

