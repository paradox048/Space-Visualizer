"""Lesson 4 challenges. Replace each `raise NotImplementedError` with your code.

Run the tests with:  python -m pytest challenges/lesson4
Use only the `math` module.
"""

import math  # noqa: F401  (you'll need it)


def unit_vector(ra_deg: float, dec_deg: float) -> tuple[float, float, float]:
    """1. The direction of a point on the sky, as an arrow of length 1."""
    raise NotImplementedError("challenge 1")


def angle_between_deg(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    """2. The angle between two unit vectors, in degrees."""
    raise NotImplementedError("challenge 2")


def closest_star(corner: tuple[float, float], stars: list[tuple[float, float]], max_deg: float) -> int | None:
    """3. The index of the star (ra_deg, dec_deg) nearest to `corner`, or None
    if none is within max_deg. Don't call acos: compare dot products."""
    raise NotImplementedError("challenge 3")


def segments(polyline: list[tuple[float, float]], stars: list[tuple[float, float]], max_deg: float) -> list[tuple[int, int]]:
    """4. Turn one line of a constellation figure (a list of corners) into
    pairs of star indexes. Skip a piece if either end has no star, or both
    ends are the same star."""
    raise NotImplementedError("challenge 4")
