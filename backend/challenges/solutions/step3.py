"""SPOILERS: answers to the step 3 backend challenges. Try them yourself first!"""

import itertools
import math
import re

PATTERN_RA = re.compile(r"(\d+)h(\d+)m([\d.]+)s")
PATTERN_DEC = re.compile(r"([+-]?)(\d+)d(\d+)m([\d.]+)s")


def parse_ra(text: str) -> float:
    h, m, s = PATTERN_RA.fullmatch(text).groups()
    return int(h) + int(m) / 60 + float(s) / 3600


def parse_dec(text: str) -> float:
    sign, d, m, s = PATTERN_DEC.fullmatch(text).groups()
    value = int(d) + int(m) / 60 + float(s) / 3600
    return -value if sign == "-" else value


def sky_to_xyz(ra_hours: float, dec_deg: float, dist: float) -> tuple[float, float, float]:
    ra = math.radians(ra_hours * 15)  # 24 h = 360 degrees, so 1 h = 15 degrees
    dec = math.radians(dec_deg)
    return (
        dist * math.cos(dec) * math.cos(ra),
        dist * math.cos(dec) * math.sin(ra),
        dist * math.sin(dec),
    )


def schwarzschild_radius_km(mass_msun: float) -> float:
    G, c, m_sun = 6.674e-11, 2.998e8, 1.989e30
    return 2 * G * mass_msun * m_sun / c**2 / 1000


def angular_size_deg(size_ly: float, dist_ly: float) -> float:
    return 2 * math.degrees(math.atan((size_ly / 2) / dist_ly))


def closest_pair(objects: list[tuple[str, float, float, float]]) -> tuple[str, str]:
    best = min(itertools.combinations(objects, 2), key=lambda p: math.dist(p[0][1:], p[1][1:]))
    return tuple(sorted((best[0][0], best[1][0])))
