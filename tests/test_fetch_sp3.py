from pathlib import Path
from email.message import Message
from unittest.mock import Mock, patch

import pytest

from scripts.fetch_sp3 import fetch, write_atomic


FIXTURE = Path("tests/fixtures/fictional_qzss.sp3").read_bytes()


class Response:
    def __init__(self, payload: bytes, disposition: str) -> None:
        self.payload = payload
        self.headers = Message()
        self.headers["Content-Disposition"] = disposition

    def __enter__(self) -> "Response":
        return self

    def __exit__(self, *_: object) -> None:
        return None

    def read(self) -> bytes:
        return self.payload


def test_write_atomic(tmp_path: Path) -> None:
    destination = tmp_path / "nested" / "orbit.sp3"
    write_atomic(destination, b"test")
    assert destination.read_bytes() == b"test"


@patch("scripts.fetch_sp3.urllib.request.urlopen")
def test_fetch_validates_sp3_and_reads_filename(urlopen: Mock) -> None:
    urlopen.return_value = Response(FIXTURE, 'attachment; filename="fictional.sp3"')
    payload, filename = fetch("https://example.invalid", retries=1)
    assert payload == FIXTURE
    assert filename == "fictional.sp3"


@patch("scripts.fetch_sp3.time.sleep")
@patch("scripts.fetch_sp3.urllib.request.urlopen")
def test_fetch_retries_and_rejects_invalid_data(urlopen: Mock, sleep: Mock) -> None:
    urlopen.return_value = Response(b"not sp3", "attachment; filename=broken.sp3")
    with pytest.raises(RuntimeError, match="取得に失敗"):
        fetch("https://example.invalid", retries=3)
    assert urlopen.call_count == 3
    assert sleep.call_count == 2

