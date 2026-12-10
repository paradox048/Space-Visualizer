"""Tests for constellation lines (/api/constellations)."""

import json

import numpy as np
import pandas as pd
from fastapi.testclient import TestClient

from app import constellations
from app.main import app


def tiny_stars():
    # Three bright stars and one too faint for a figure. ra is in hours.
    return pd.DataFrame({
        "id": [1, 2, 3, 4],
        "ra": [0.0, 1.0, 2.0, 3.0],
        "dec": [0.0, 10.0, 20.0, 30.0],
        "mag": [1.0, 2.0, 3.0, 9.0],
        "x": [1.0, 2.0, 3.0, 4.0], "y": [0.0, 0.0, 0.0, 0.0], "z": [0.0, 1.0, 2.0, 3.0],
    })


def write_lines(tmp_path, coords):
    path = tmp_path / "lines.json"
    path.write_text(json.dumps({"type": "FeatureCollection", "features": [
        {"type": "Feature", "id": "Tst", "geometry": {"type": "MultiLineString", "coordinates": coords}},
    ]}))
    return path


def test_corners_are_matched_to_nearby_stars(tmp_path):
    # RA in degrees here (1 hour = 15 degrees), a little off each star.
    path = write_lines(tmp_path, [[[0.05, 0.05], [15.1, 10.0], [29.9, 20.1]]])
    seg = constellations.constellation_segments(tiny_stars(), path)
    assert seg["count"] == 2
    assert (seg["a_id"], seg["b_id"]) == ([1, 2], [2, 3])
    assert (seg["x1"][1], seg["z2"][1]) == (2.0, 2.0)


def test_lines_to_unknown_or_faint_stars_are_dropped(tmp_path):
    # The second corner is nowhere near a star; the third is the faint one.
    path = write_lines(tmp_path, [[[0, 0], [100, -40]], [[29.9, 20.1], [45, 30]]])
    assert constellations.constellation_segments(tiny_stars(), path)["count"] == 0


def test_negative_ra_wraps_around():
    # d3-celestial writes RA past 180 degrees as negative numbers.
    v = constellations.unit_vectors(np.array([-90.0 % 360]), np.array([0.0]))
    assert np.allclose(v[0], [0, -1, 0], atol=1e-9)


def test_endpoint_with_the_real_catalog():
    with TestClient(app) as client:
        data = client.get("/api/constellations").json()
    assert data["count"] > 500  # almost every line finds its stars
    assert "Ori" in data["name"] and "UMa" in data["name"]
    assert len(data["x1"]) == data["count"]


def test_segments_carry_velocities_for_the_time_machine(tmp_path):
    path = write_lines(tmp_path, [[[0.0, 0.0], [15.0, 10.0]]])
    stars = tiny_stars().assign(vx=[0.1, 0.2, 0.3, 0.4], vy=0.0, vz=0.0)
    seg = constellations.constellation_segments(stars, path)
    assert seg["count"] == 1
    assert seg["vx1"] == [0.1] and seg["vx2"] == [0.2]
    # Without velocities in the table, the lines just stay put.
    still = constellations.constellation_segments(tiny_stars(), path)
    assert still["vx1"] == [0.0] and still["vz2"] == [0.0]
