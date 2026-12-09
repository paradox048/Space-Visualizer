import numpy as np
import pytest

from app import sky
from challenges.sky.challenges import asinh_stretch, linear_stretch, pixel_to_sky, rgb_composite


def test_1_corners_and_centre():
    assert pixel_to_sky(0, 0, 360, 180) == pytest.approx((0.5, 89.5))
    assert pixel_to_sky(359, 179, 360, 180) == pytest.approx((359.5, -89.5))
    assert pixel_to_sky(720, 360, 1440, 720) == pytest.approx((180.125, -0.125))


def test_1_matches_the_real_code():
    ra, dec = sky.map_pixel_to_sky(48, 24)
    for row, col in [(0, 0), (5, 17), (23, 47)]:
        assert pixel_to_sky(col, row, 48, 24) == pytest.approx((ra[row, col], dec[row, col]))


def test_2_linear():
    out = linear_stretch(np.array([-5.0, 0.0, 5.0, 10.0, 99.0, np.nan]), 0, 10)
    assert out == pytest.approx([0, 0, 0.5, 1, 1, 0])


def test_2_asinh_lifts_the_faint_end_but_keeps_the_ends():
    values = np.array([0.0, 0.1, 1.0, 10.0])
    out = asinh_stretch(values, 0, 10)
    assert out[0] == 0 and out[-1] == pytest.approx(1)
    assert out[1] > 3 * linear_stretch(values, 0, 10)[1]
    assert np.all(np.diff(out) > 0)


def test_2_matches_the_real_code():
    values = np.random.default_rng(1).lognormal(size=1000)
    lo, hi = np.percentile(values, [1, 99.7])
    assert asinh_stretch(values, lo, hi) == pytest.approx(sky.asinh_stretch(values))


def test_3_rgb():
    red = np.array([[1.0, 0.0]])
    green = np.array([[0.5, 0.0]])
    blue = np.array([[0.0, 1.0]])
    out = rgb_composite(red, green, blue)
    assert out.shape == (1, 2, 3) and out.dtype == np.uint8
    assert out.tolist() == [[[255, 128, 0], [0, 0, 255]]]
