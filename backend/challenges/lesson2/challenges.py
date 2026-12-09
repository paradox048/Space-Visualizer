"""Lesson 2 challenges. Replace each `raise NotImplementedError` with your code.

Run the tests with:  python -m pytest challenges/lesson2
"""

import os  # noqa: F401  (you'll need these)
import tempfile  # noqa: F401
from datetime import date, datetime, timedelta, timezone  # noqa: F401
from pathlib import Path


def apod_day(now: datetime) -> date:
    """1. Which day's Astronomy Picture of the Day is up at `now`?
    A new one goes up at midnight US Eastern time (UTC-5)."""
    raise NotImplementedError("challenge 1")


def days_to_try(today: date) -> list[date]:
    """2. Today's picture might not be up yet. Which days should we ask for, in order?"""
    raise NotImplementedError("challenge 2")


def is_jpeg(data: bytes) -> bool:
    """3. Is this really a JPEG, or (say) an HTML error page that answered 200?"""
    raise NotImplementedError("challenge 3")


def write_atomically(path: Path, content: bytes) -> None:
    """4. Save a file so nobody ever sees half of it, and leave no temporary file behind."""
    raise NotImplementedError("challenge 4")
