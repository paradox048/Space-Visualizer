import math

import pytest

from app.data import sky_to_cartesian
from app.objects import CATALOG, objects_table, parse_ra_dec
from challenges.step3.challenges import (
    angular_size_deg,
    closest_pair,
    parse_dec,
    parse_ra,
    schwarzschild_radius_km,
    sky_to_xyz,
)


@pytest.mark.parametrize("obj", CATALOG, ids=lambda o: o.id)
def test_1_parse_matches_astropy(obj):
    ra_h, dec_d = parse_ra_dec(obj.ra, obj.dec)
    assert parse_ra(obj.ra) == pytest.approx(ra_h, abs=1e-6)
    assert parse_dec(obj.dec) == pytest.approx(dec_d, abs=1e-6)


def test_1_negative_zero_degrees():
    assert parse_dec("-00d30m00s") == pytest.approx(-0.5)


@pytest.mark.parametrize("ra,dec,d", [(0, 0, 10), (6, 0, 1), (5.588, -5.391, 1344), (17.76, -29.0, 25600), (12, 89, 3)])
def test_2_sky_to_xyz_matches_astropy(ra, dec, d):
    x, y, z = sky_to_cartesian([ra], [dec], [d])
    assert sky_to_xyz(ra, dec, d) == pytest.approx((x[0], y[0], z[0]), abs=1e-6 * d + 1e-9)


def test_3_schwarzschild():
    assert schwarzschild_radius_km(1) == pytest.approx(2.95, abs=0.01)
    # Sagittarius A*: about 12 million km, roughly 17 times the Sun's radius.
    assert schwarzschild_radius_km(4_154_000) == pytest.approx(12.27e6, rel=0.01)


def test_4_angular_size():
    assert angular_size_deg(24, 1344) == pytest.approx(1.023, abs=0.01)
    # Something as wide as it is far away fills about 53 degrees.
    assert angular_size_deg(1, 1) == pytest.approx(2 * math.degrees(math.atan(0.5)))


def test_5_closest_pair():
    pts = [("a", 0, 0, 0), ("c", 10, 0, 0), ("b", 10, 1, 0), ("d", -5, 0, 0)]
    assert closest_pair(pts) == ("b", "c")
    real = [(o["name"], o["x"], o["y"], o["z"]) for o in objects_table()]
    assert closest_pair(real) == ("Horsehead Nebula", "Orion Nebula")
