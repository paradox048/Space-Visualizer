"""Answers for lesson 2."""

import os
import tempfile
from datetime import date, datetime, timedelta, timezone
from pathlib import Path


def apod_day(now: datetime) -> date:
    return (now.astimezone(timezone.utc) - timedelta(hours=5)).date()


def days_to_try(today: date) -> list[date]:
    return [today, today - timedelta(days=1)]


def is_jpeg(data: bytes) -> bool:
    return data[:3] == b"\xff\xd8\xff"


def write_atomically(path: Path, content: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=path.name + ".", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(content)
        os.replace(tmp, path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise
