"""Lesson 6 challenges. Replace each `raise NotImplementedError` with your code.

Run the tests with:  python -m pytest challenges/lesson6
No astropy: just `math` and `re`.
"""

import math  # noqa: F401  (you'll need these)
import re  # noqa: F401


def parse_plain(ra: str, dec: str) -> tuple[float, float] | None:
    """1. Plain numbers: RA in hours ("5.588"), Dec in degrees ("-5.39").
    None if they aren't numbers. ValueError if they're out of range
    (RA 0 to under 24, Dec -90 to 90), or "nan", or "inf"."""
    raise NotImplementedError("challenge 1")


def parse_sexagesimal(text: str) -> float:
    """2. "05h35m17s", "-05d23m28s", "05:35:17" or "-05:23:28" -> a plain number.
    ValueError if it doesn't look like that."""
    raise NotImplementedError("challenge 2")


def parse_position(ra: str, dec: str) -> tuple[float, float]:
    """3. Either form, checked. Same answers as parse_position in app/place.py."""
    raise NotImplementedError("challenge 3")
