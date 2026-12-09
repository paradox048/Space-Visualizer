"""Tests for placing your own picture (/api/place)."""

import math

from fastapi.testclient import TestClient

from app.main import app
from app.objects import objects_table
from app.place import parse_position, place


def test_both_ways_of_writing_a_position_agree():
    a = parse_position("05h35m17.3s", "-05d23m28s")
    b = parse_position("05:35:17.3", "-05:23:28")
    c = parse_position("5.58814", "-5.39111")
    for other in (b, c):
        assert math.isclose(a[0], other[0], abs_tol=1e-4)
        assert math.isclose(a[1], other[1], abs_tol=1e-4)


def test_matches_the_catalog_object_at_the_same_spot():
    orion = next(o for o in objects_table() if o["id"] == "m42")
    p = place(str(orion["ra_hours"]), str(orion["dec_deg"]), orion["dist_ly"])
    assert math.dist((p["x"], p["y"], p["z"]), (orion["x"], orion["y"], orion["z"])) < 0.01 * orion["dist_ly"]


def test_endpoint():
    with TestClient(app) as client:
        ok = client.get("/api/place", params={"ra": "0", "dec": "90", "dist_ly": 10}).json()
        assert math.isclose(ok["z"], 10, abs_tol=1e-3)  # straight at the north celestial pole
        assert client.get("/api/place", params={"ra": "nonsense", "dec": "x", "dist_ly": 10}).status_code == 400
        assert client.get("/api/place", params={"ra": "1", "dec": "95", "dist_ly": 10}).status_code == 400
        assert client.get("/api/place", params={"ra": "1", "dec": "2", "dist_ly": -5}).status_code == 422
        # float() reads these, but they aren't positions: 400, never a 500.
        for ra, dec in [("nan", "0"), ("inf", "0"), ("1e400", "0"), ("0", "nan"), ("25", "0"), ("-3", "0")]:
            assert client.get("/api/place", params={"ra": ra, "dec": dec, "dist_ly": 10}).status_code == 400, (ra, dec)
