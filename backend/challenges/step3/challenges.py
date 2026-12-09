"""Step 3 challenges. Replace each `raise NotImplementedError` with your code.

Run the tests with:  python -m pytest challenges/step3
"""

import math  # noqa: F401  (you'll need it)
import re  # noqa: F401


def parse_ra(text: str) -> float:
    """'05h35m17s' -> right ascension in hours (about 5.588)."""
    raise NotImplementedError("challenge 1")


def parse_dec(text: str) -> float:
    """'-05d23m28s' -> declination in degrees (about -5.391)."""
    raise NotImplementedError("challenge 1")


def sky_to_xyz(ra_hours: float, dec_deg: float, dist: float) -> tuple[float, float, float]:
    """Right ascension, declination and distance -> (x, y, z)."""
    raise NotImplementedError("challenge 2")


def schwarzschild_radius_km(mass_msun: float) -> float:
    """Event horizon radius in km for a black hole of this many Suns."""
    raise NotImplementedError("challenge 3")


def angular_size_deg(size_ly: float, dist_ly: float) -> float:
    """How many degrees across something looks from Earth."""
    raise NotImplementedError("challenge 4")


def closest_pair(objects: list[tuple[str, float, float, float]]) -> tuple[str, str]:
    """Names of the two objects nearest each other, alphabetical order."""
    raise NotImplementedError("challenge 5")
