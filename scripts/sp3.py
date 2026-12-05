"""必要最小限の SP3-c Position ファイル解析。"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Iterable


class Sp3Error(ValueError):
    """入力が対応する SP3 として不正な場合。"""


@dataclass(frozen=True)
class Sp3Header:
    version: str
    coordinate_system: str
    time_system: str
    interval_seconds: float
    declared_epochs: int
    satellite_ids: tuple[str, ...]


@dataclass(frozen=True)
class Position:
    epoch: datetime
    satellite_id: str
    x_m: float
    y_m: float
    z_m: float
    predicted: bool


@dataclass(frozen=True)
class Sp3Data:
    header: Sp3Header
    positions: tuple[Position, ...]


def _epoch(line: str, line_number: int) -> datetime:
    try:
        fields = line[1:].split()
        year, month, day, hour, minute = map(int, fields[:5])
        seconds = float(fields[5])
        whole_seconds = int(seconds)
        microseconds = round((seconds - whole_seconds) * 1_000_000)
        return datetime(year, month, day, hour, minute, whole_seconds, microseconds)
    except (IndexError, TypeError, ValueError) as error:
        raise Sp3Error(f"{line_number} 行目: 不正なエポック") from error


def _satellite_ids(lines: list[str]) -> tuple[str, ...]:
    ids: list[str] = []
    for line in lines:
        if not line.startswith("+") or line.startswith("++"):
            continue
        payload = line[9:60]
        ids.extend(
            payload[index : index + 3]
            for index in range(0, len(payload), 3)
            if payload[index : index + 3].strip(" 0")
        )
    return tuple(ids)


def parse_sp3(text: str, *, systems: Iterable[str] = ("J",)) -> Sp3Data:
    """SP3-c の位置を解析し、km を m に変換する。

    日時はヘッダー記載の時刻系の naive datetime として保持する。
    """

    lines = text.splitlines()
    while lines and not lines[-1].strip():
        lines.pop()
    if not lines or not lines[0].startswith("#cP"):
        raise Sp3Error("SP3-c Position ファイルではありません")
    if not lines or lines[-1].strip() != "EOF":
        raise Sp3Error("SP3 の EOF がありません")

    try:
        first = lines[0]
        declared_epochs = int(first[32:39])
        coordinate_system = first[46:51].strip()
        interval_seconds = float(lines[1][24:38])
        time_line = next(line for line in lines if line.startswith("%c"))
        time_system = time_line[9:12].strip()
    except (IndexError, StopIteration, ValueError) as error:
        raise Sp3Error("SP3 ヘッダーが不正です") from error

    header = Sp3Header(
        version="c",
        coordinate_system=coordinate_system,
        time_system=time_system,
        interval_seconds=interval_seconds,
        declared_epochs=declared_epochs,
        satellite_ids=_satellite_ids(lines),
    )
    if not coordinate_system or not time_system or interval_seconds <= 0:
        raise Sp3Error("座標系、時刻系、またはサンプリング間隔が不正です")

    allowed = frozenset(systems)
    current_epoch: datetime | None = None
    positions: list[Position] = []
    seen: set[tuple[datetime, str]] = set()
    epoch_count = 0

    for line_number, line in enumerate(lines, start=1):
        if line.startswith("*"):
            current_epoch = _epoch(line, line_number)
            epoch_count += 1
            continue
        if not line.startswith("P") or len(line) < 4 or line[1] not in allowed:
            continue
        if current_epoch is None:
            raise Sp3Error(f"{line_number} 行目: エポック以前の位置レコード")
        try:
            values = tuple(float(line[start:end]) for start, end in ((4, 18), (18, 32), (32, 46)))
        except ValueError as error:
            raise Sp3Error(f"{line_number} 行目: 不正な座標") from error
        if values == (0.0, 0.0, 0.0) or any(abs(value) >= 999999.0 for value in values):
            continue
        satellite_id = line[1:4]
        key = (current_epoch, satellite_id)
        if key in seen:
            raise Sp3Error(f"{line_number} 行目: 重複する位置 {satellite_id}")
        seen.add(key)
        positions.append(
            Position(
                epoch=current_epoch,
                satellite_id=satellite_id,
                x_m=values[0] * 1000,
                y_m=values[1] * 1000,
                z_m=values[2] * 1000,
                predicted=len(line) >= 80 and line[79] == "P",
            )
        )

    if epoch_count != declared_epochs:
        raise Sp3Error(f"エポック数がヘッダーと不一致です: {epoch_count} != {declared_epochs}")
    if not positions:
        raise Sp3Error("対象衛星の有効な位置がありません")
    return Sp3Data(header=header, positions=tuple(positions))


def load_sp3(path: Path, *, systems: Iterable[str] = ("J",)) -> Sp3Data:
    return parse_sp3(path.read_text(encoding="ascii"), systems=systems)

