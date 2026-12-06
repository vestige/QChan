"""Fail when Git tracks QZSS source data or generated web data."""

from __future__ import annotations

import subprocess
from pathlib import PurePosixPath
from typing import Iterable


ALLOWED_ORBIT_FILES = {
    PurePosixPath("tests/fixtures/fictional_qzss.sp3"),
    PurePosixPath("demo/fictional_qzss.sp3"),
}
FORBIDDEN_DIRECTORIES = (PurePosixPath("data"), PurePosixPath("public/data"))
FORBIDDEN_SUFFIXES = {".sp3", ".czml"}


def find_forbidden_paths(paths: Iterable[str]) -> list[str]:
    forbidden: list[str] = []

    for value in paths:
        path = PurePosixPath(value)
        if path in ALLOWED_ORBIT_FILES:
            continue

        in_forbidden_directory = any(
            path == directory or directory in path.parents
            for directory in FORBIDDEN_DIRECTORIES
        )
        if in_forbidden_directory or path.suffix.lower() in FORBIDDEN_SUFFIXES:
            forbidden.append(value)

    return sorted(forbidden)


def tracked_files() -> list[str]:
    result = subprocess.run(
        ["git", "ls-files", "-z"],
        check=True,
        capture_output=True,
        text=True,
    )
    return [path for path in result.stdout.split("\0") if path]


def main() -> int:
    forbidden = find_forbidden_paths(tracked_files())
    if not forbidden:
        print("Repository data policy passed: no real orbit data is tracked.")
        return 0

    print("Repository data policy failed. Remove these tracked data files:")
    for path in forbidden:
        print(f"- {path}")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
