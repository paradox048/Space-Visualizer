"""Constellation lines, joined to real stars so they can be drawn in 3D.

The stick figures come from d3-celestial by Olaf Frohn (BSD licence, see
static_data/LICENSE-d3-celestial.txt). They are drawn on the sky, so each
corner is only a direction: right ascension and declination in degrees. To
draw them in 3D we find the catalog star at each corner, and use its real
distance. Seen from Earth the figures look as usual; fly away and they fall
apart, because the stars in a constellation are at very different distances.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

LINES_FILE = Path(__file__).resolve().parent / "static_data" / "constellations.lines.json"

# A corner matches a star if they are this close on the sky.
MATCH_DEG = 0.25
# Only bright stars are drawn in constellation figures.
FAINTEST_MAG = 6.5


def unit_vectors(ra_deg: np.ndarray, dec_deg: np.ndarray) -> np.ndarray:
    """Directions on the sky as (n, 3) unit vectors. Only used to compare angles."""
    ra, dec = np.radians(ra_deg), np.radians(dec_deg)
    return np.column_stack([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)])


def read_lines(path: Path = LINES_FILE) -> list[tuple[str, list[list[tuple[float, float]]]]]:
    """[(constellation, [polyline of (ra_deg, dec_deg) corners, ...]), ...]"""
    data = json.loads(path.read_text(encoding="utf-8"))
    out = []
    for feature in data["features"]:
        polylines = [[(ra % 360, dec) for ra, dec in line] for line in feature["geometry"]["coordinates"]]
        out.append((feature["id"], polylines))
    return out


def constellation_segments(stars: pd.DataFrame, path: Path = LINES_FILE) -> dict:
    """Every line of every figure as two catalog stars, in parallel arrays.

    `stars` is the table from load_stars (ra in hours, dec in degrees, x/y/z in ly).
    A segment is left out if either end has no catalog star close enough
    (for example a star too far away to have a known distance).
    """
    bright = stars[stars["mag"] <= FAINTEST_MAG].reset_index(drop=True)
    star_dirs = unit_vectors(bright["ra"].to_numpy() * 15, bright["dec"].to_numpy())
    cos_limit = np.cos(np.radians(MATCH_DEG))

    figures = read_lines(path)
    corners = [c for _, lines in figures for line in lines for c in line]
    corner_dirs = unit_vectors(np.array([c[0] for c in corners]), np.array([c[1] for c in corners]))
    # The dot product of two unit vectors is the cosine of the angle between them,
    # so the biggest dot product is the closest star.
    dots = corner_dirs @ star_dirs.T
    best = dots.argmax(axis=1)
    found = dots[np.arange(len(corners)), best] >= cos_limit
    row_of = {c: (int(best[i]) if found[i] else None) for i, c in enumerate(corners)}

    names, a_rows, b_rows = [], [], []
    for name, lines in figures:
        for line in lines:
            for p, q in zip(line, line[1:]):
                a, b = row_of[p], row_of[q]
                if a is not None and b is not None and a != b:
                    names.append(name)
                    a_rows.append(a)
                    b_rows.append(b)

    def col(rows, c, nd=3):
        return [round(float(v), nd) for v in bright[c].to_numpy()[rows]]

    return {
        "count": len(names),
        "name": names,
        "a_id": [int(v) for v in bright["id"].to_numpy()[a_rows]],
        "b_id": [int(v) for v in bright["id"].to_numpy()[b_rows]],
        "x1": col(a_rows, "x"), "y1": col(a_rows, "y"), "z1": col(a_rows, "z"),
        "x2": col(b_rows, "x"), "y2": col(b_rows, "y"), "z2": col(b_rows, "z"),
        # Each end's velocity in ly per 1000 years, so the figures can move
        # with the time machine. 0 if the table has no velocities.
        **{
            f"{axis}{end}": col(rows, axis, 5) if axis in bright else [0.0] * len(rows)
            for end, rows in (("1", a_rows), ("2", b_rows))
            for axis in ("vx", "vy", "vz")
        },
    }
