import pytest

from app import place
from challenges.lesson6.challenges import parse_plain, parse_position, parse_sexagesimal


def test_1_plain_numbers():
    assert parse_plain("5.588", "-5.39") == pytest.approx((5.588, -5.39))
    assert parse_plain("05h35m17s", "-05d23m28s") is None


@pytest.mark.parametrize("ra,dec", [("24", "0"), ("-1", "0"), ("1", "91"), ("nan", "0"), ("1", "inf")])
def test_1_out_of_range(ra, dec):
    with pytest.raises(ValueError):
        parse_plain(ra, dec)


def test_2_sexagesimal():
    assert parse_sexagesimal("05h35m17s") == pytest.approx(5 + 35 / 60 + 17 / 3600)
    assert parse_sexagesimal("-05d23m28s") == pytest.approx(-(5 + 23 / 60 + 28 / 3600))
    assert parse_sexagesimal("-00:34:51.93") == pytest.approx(-(34 / 60 + 51.93 / 3600))
    with pytest.raises(ValueError):
        parse_sexagesimal("the Orion Nebula")


@pytest.mark.parametrize("ra,dec", [
    ("05h35m17s", "-05d23m28s"), ("05:35:17", "-05:23:28"), ("17:45:40.04", "-29:00:28.17"),
    ("5.588", "-5.39"), ("0", "90"),
])
def test_3_matches_the_real_code(ra, dec):
    assert parse_position(ra, dec) == pytest.approx(place.parse_position(ra, dec), abs=1e-6)


def test_3_bad_input():
    for ra, dec in [("hello", "world"), ("25h00m00s", "0d0m0s"), ("05:35:17", "-95:00:00")]:
        with pytest.raises(ValueError):
            parse_position(ra, dec)
        with pytest.raises(ValueError):
            place.parse_position(ra, dec)
