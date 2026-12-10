"""Answers for lesson 4."""

import math


def unit_vector(ra_deg: float, dec_deg: float) -> tuple[float, float, float]:
    ra, dec = math.radians(ra_deg), math.radians(dec_deg)
    return (math.cos(dec) * math.cos(ra), math.cos(dec) * math.sin(ra), math.sin(dec))


def angle_between_deg(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    return math.degrees(math.acos(max(-1.0, min(1.0, dot))))


def closest_star(corner: tuple[float, float], stars: list[tuple[float, float]], max_deg: float) -> int | None:
    c = unit_vector(*corner)
    best, best_dot = None, math.cos(math.radians(max_deg))
    for i, star in enumerate(stars):
        dot = sum(x * y for x, y in zip(c, unit_vector(*star)))
        if dot >= best_dot:
            best, best_dot = i, dot
    return best


def segments(polyline: list[tuple[float, float]], stars: list[tuple[float, float]], max_deg: float) -> list[tuple[int, int]]:
    rows = [closest_star(c, stars, max_deg) for c in polyline]
    return [(a, b) for a, b in zip(rows, rows[1:]) if a is not None and b is not None and a != b]
