"""Run from the backend folder:  python -m pytest"""

import numpy as np
from fastapi.testclient import TestClient

from app.colors import bv_to_rgb
from app.data import sky_to_cartesian
from app.main import app


def test_cartesian_matches_known_direction():
    # RA 0h, Dec 0 at 10 ly sits on the +x axis.
    x, y, z = sky_to_cartesian([0.0], [0.0], [10.0])
    assert np.allclose([x[0], y[0], z[0]], [10, 0, 0], atol=1e-6)
    # Dec +90 points at the north celestial pole (+z).
    x, y, z = sky_to_cartesian([0.0], [90.0], [5.0])
    assert np.allclose([x[0], y[0], z[0]], [0, 0, 5], atol=1e-6)


def test_hot_stars_are_bluer_than_cool_stars():
    hot, cool = bv_to_rgb(np.array([-0.3, 1.8]))
    assert hot[2] > hot[0]   # blue > red for a hot star
    assert cool[0] > cool[2]  # red > blue for a cool star


def test_stars_endpoint():
    with TestClient(app) as client:
        resp = client.get("/api/stars", params={"max_dist_ly": 20})
        assert resp.status_code == 200
        data = resp.json()
        assert 50 < data["count"] < 300
        assert len(data["x"]) == data["count"]
        assert all(d <= 20 for d in data["dist_ly"])

        # Sirius is about 8.6 light years away.
        names = dict(zip(data["name"], data["dist_ly"]))
        assert abs(names["Sirius"] - 8.6) < 0.2


def test_stars_have_velocities_and_colour_index():
    """The time machine and HR diagram need these columns."""
    with TestClient(app) as client:
        data = client.get("/api/stars", params={"max_dist_ly": 10}).json()
        for col in ("ci", "vx", "vy", "vz"):
            assert len(data[col]) == data["count"]
        star = {n: i for i, n in enumerate(data["name"])}
        # Barnard's Star is the fastest-moving star on our sky: about
        # 140 km/s, which is roughly 0.47 light years every 1000 years.
        i = star["Barnard's Star"]
        speed = (data["vx"][i] ** 2 + data["vy"][i] ** 2 + data["vz"][i] ** 2) ** 0.5
        assert 0.3 < speed < 0.6
        # Sirius is a hot white star (B-V near 0), Proxima a cool red dwarf.
        assert data["ci"][star["Sirius"]] < 0.1
        assert data["ci"][star["Proxima Centauri"]] > 1.5


def test_unknown_colour_index_is_null():
    """A guessed colour would put a star in the wrong place on the HR diagram."""
    with TestClient(app) as client:
        data = client.get("/api/stars", params={"max_dist_ly": 100}).json()
        assert any(c is None for c in data["ci"])
