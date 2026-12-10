import math

import numpy as np
import pytest

from app.constellations import unit_vectors
from challenges.lesson4.challenges import angle_between_deg, closest_star, segments, unit_vector


def test_1_unit_vector():
    assert unit_vector(0, 0) == pytest.approx((1, 0, 0))
    assert unit_vector(90, 0) == pytest.approx((0, 1, 0))
    assert unit_vector(123, 90) == pytest.approx((0, 0, 1))
    assert math.hypot(*unit_vector(37, -51)) == pytest.approx(1)


def test_1_matches_the_real_code():
    real = unit_vectors(np.array([88.79, 279.23]), np.array([7.41, 38.78]))
    assert unit_vector(88.79, 7.41) == pytest.approx(tuple(real[0]))
    assert unit_vector(279.23, 38.78) == pytest.approx(tuple(real[1]))


def test_2_angles():
    assert angle_between_deg(unit_vector(0, 0), unit_vector(90, 0)) == pytest.approx(90)
    assert angle_between_deg(unit_vector(10, 20), unit_vector(10, 20)) == pytest.approx(0, abs=1e-6)
    # Betelgeuse to Rigel is about 18.6 degrees.
    assert angle_between_deg(unit_vector(88.79, 7.41), unit_vector(78.63, -8.20)) == pytest.approx(18.6, abs=0.1)
    # RA lines bunch up near the pole: 180 degrees of RA apart at Dec 89 is only 2 degrees.
    assert angle_between_deg(unit_vector(0, 89), unit_vector(180, 89)) == pytest.approx(2)


def test_3_closest_star():
    stars = [(10.0, 0.0), (10.2, 0.0), (200.0, -30.0)]
    assert closest_star((10.15, 0.0), stars, 0.25) == 1
    assert closest_star((199.9, -30.1), stars, 0.25) == 2
    assert closest_star((50.0, 50.0), stars, 0.25) is None


def test_3_wraps_around_ra_zero():
    assert closest_star((359.95, 5.0), [(0.05, 5.0)], 0.25) == 0


def test_4_segments():
    stars = [(0.0, 0.0), (5.0, 0.0), (5.0, 5.0)]
    line = [(0.0, 0.0), (5.0, 0.0), (5.01, 0.0), (5.0, 5.0), (80.0, 80.0), (0.0, 0.0)]
    assert segments(line, stars, 0.25) == [(0, 1), (1, 2)]
