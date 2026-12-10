"""Lesson 3 challenges. Replace each `raise NotImplementedError` with your code.

Run the tests with:  python -m pytest challenges/lesson3
"""

import re  # noqa: F401  (you'll need it)


def catalog_number(name: str | None, prefix: str) -> int | None:
    """1. "HIP 16537" with prefix "HIP" -> 16537. Anything else -> None."""
    raise NotImplementedError("challenge 1")


def gliese_key(name: str) -> str:
    """2. The archive writes "GJ 876", our catalog writes "Gl 876". Make both "GJ 876"."""
    raise NotImplementedError("challenge 2")


def match_planet(planet: dict, by_hip: dict, by_hd: dict, by_gl: dict) -> int | None:
    """3. Our star id for this planet: try Hipparcos, then Henry Draper, then Gliese."""
    raise NotImplementedError("challenge 3")


# 4. Write an ADQL query for the name, host star and orbital period (in days)
# of every planet less than 10 parsecs away. The column for the distance is
# sy_dist. Try it in your browser first (see the lesson).
ADQL = "TODO"
