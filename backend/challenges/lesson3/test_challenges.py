import pandas as pd

from app.planets import _catalog_number
from challenges.lesson3.challenges import ADQL, catalog_number, gliese_key, match_planet


def test_1_catalog_number():
    assert catalog_number("HIP 16537", "HIP") == 16537
    assert catalog_number("HD 22049", "HD") == 22049
    assert catalog_number("HIP16537", "HIP") == 16537
    assert catalog_number("HD 22049", "HIP") is None
    assert catalog_number("HIP 123 b", "HIP") is None
    assert catalog_number(None, "HIP") is None


def test_1_matches_the_real_code():
    names = ["HIP 16537", "HD 22049", "HIP 7", "", None, "HIP 12 A"]
    real = _catalog_number(pd.Series(names), "HIP")
    for name, want in zip(names, real):
        got = catalog_number(name, "HIP")
        assert (got is None and pd.isna(want)) or got == want


def test_2_gliese_key():
    assert gliese_key("Gl 876") == "GJ 876"
    assert gliese_key("GJ 876") == "GJ 876"
    assert gliese_key("GJ876") == "GJ 876"
    assert gliese_key("eps Eri") == "eps Eri"


def test_3_match_planet_in_order():
    by_hip, by_hd, by_gl = {16537: 1}, {22049: 2, 128620: 3}, {"GJ 876": 4}
    assert match_planet({"hip_name": "HIP 16537", "hd_name": "HD 22049", "hostname": "eps Eri"}, by_hip, by_hd, by_gl) == 1
    assert match_planet({"hip_name": "", "hd_name": "HD 128620", "hostname": "alf Cen A"}, by_hip, by_hd, by_gl) == 3
    assert match_planet({"hip_name": None, "hd_name": None, "hostname": "GJ 876"}, by_hip, by_hd, by_gl) == 4
    assert match_planet({"hip_name": None, "hd_name": None, "hostname": "TRAPPIST-1"}, by_hip, by_hd, by_gl) is None


def test_4_adql():
    q = " ".join(ADQL.lower().split())
    assert q.startswith("select ")
    for col in ("pl_name", "hostname", "pl_orbper", "from pscomppars", "where sy_dist < 10"):
        assert col in q
