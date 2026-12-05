#!/usr/bin/env python3
"""QZSS API から SP3 をローカル取得する。"""

from __future__ import annotations

import argparse
import os
import re
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path
import sys

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.sp3 import parse_sp3

URL = "https://sys.qzss.go.jp/dod/api/get/ultra-rapid-sp3"
FILENAME = re.compile(r"filename=\"?([^\";]+)", re.IGNORECASE)


def fetch(url: str = URL, *, timeout: float = 30, retries: int = 3) -> tuple[bytes, str]:
    last_error: Exception | None = None
    for attempt in range(retries):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "QChan/phase1"})
            with urllib.request.urlopen(request, timeout=timeout) as response:
                payload = response.read()
                disposition = response.headers.get("Content-Disposition", "")
                match = FILENAME.search(disposition)
                filename = match.group(1) if match else "qzss.sp3"
                parse_sp3(payload.decode("ascii"))
                return payload, filename
        except (OSError, UnicodeDecodeError, urllib.error.URLError, ValueError) as error:
            last_error = error
            if attempt + 1 < retries:
                time.sleep(2**attempt)
    raise RuntimeError(f"SP3 の取得に失敗しました: {last_error}") from last_error


def write_atomic(destination: Path, payload: bytes) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary = tempfile.mkstemp(dir=destination.parent, prefix=f".{destination.name}.")
    try:
        with os.fdopen(descriptor, "wb") as stream:
            stream.write(payload)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, destination)
    except BaseException:
        Path(temporary).unlink(missing_ok=True)
        raise


def main() -> None:
    parser = argparse.ArgumentParser(description="QZU SP3 をローカルへ取得します（非商用利用のみ）")
    parser.add_argument("--output-dir", type=Path, default=Path("data"))
    parser.add_argument("--timeout", type=float, default=30)
    args = parser.parse_args()
    payload, filename = fetch(timeout=args.timeout)
    destination = args.output_dir / filename
    write_atomic(destination, payload)
    print(destination)


if __name__ == "__main__":
    main()

