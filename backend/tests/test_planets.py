"""Tests for exoplanets (step 5). No internet needed: a small CSV in the
archive's format stands in for the real download."""

import os
import time

import httpx
import numpy as np
import pandas as pd
from fastapi.testclient import TestClient

from app import main, planets

ARCHIVE_CSV = """pl_name,hostname,hip_name,hd_name,pl_orbper,pl_rade,pl_bmasse,disc_year,discoverymethod
eps Eri b,eps Eri,HIP 16537,HD 22049,2690,,209.8,2000,Radial Velocity
GJ 876 b,GJ 876,,,61.1166,13.3,723.2,1998,Radial Velocity
GJ 876 c,GJ 876,,,30.0881,13.9,226.9,2000,Radial Velocity
51 Peg b,51 Peg,,HD 217014,4.230785,,146.0,1995,Radial Velocity
Kepler-1 b,Kepler-1,,,2.47,13.0,,2006,Transit
"""

# A tiny stand-in for the HYG catalog, with the columns load_stars keeps.
STARS = pd.DataFrame({
    "id": [0, 16496, 113020, 113357],
    "hip": [np.nan, 16537.0, np.nan, 113357.0],
    "hd": [np.nan, 22049.0, np.nan, 217014.0],
    "gl": ["", "Gl 144", "Gl 876", "Gl 882"],
    "proper": ["Sol", "Ran", "", ""],
})


def write_csv(tmp_path):
    path = tmp_path / "exoplanets.csv"
    path.write_text(ARCHIVE_CSV)
    return path


def test_planets_are_matched_by_catalog_number(tmp_path):
    table = planets.load_planets(STARS, path=write_csv(tmp_path))
    by_star = table.groupby("star_id")["pl_name"].apply(list).to_dict()
    assert by_star[16496] == ["eps Eri b"]  # Hipparcos number
    assert by_star[113357] == ["51 Peg b"]  # Henry Draper number
    assert by_star[113020] == ["GJ 876 c", "GJ 876 b"]  # Gliese, sorted by orbit
    assert "Kepler-1 b" not in table["pl_name"].tolist()  # its star isn't in our catalog


def test_columns_use_null_for_missing_numbers(tmp_path):
    cols = planets.planets_columns(planets.load_planets(STARS, path=write_csv(tmp_path)))
    assert cols["count"] == 4
    i = cols["name"].index("eps Eri b")
    assert cols["radius_earth"][i] is None
    assert cols["mass_earth"][i] == 209.8
    assert cols["year"][i] == 2000


def fake_archive(monkeypatch, response):
    calls = []

    def fake_get(url, **kw):
        calls.append(kw["params"]["query"])
        if isinstance(response, Exception):
            raise response
        return response

    monkeypatch.setattr(planets.httpx, "get", fake_get)
    return calls


def test_download_once_and_refresh_when_a_week_old(tmp_path, monkeypatch):
    calls = fake_archive(monkeypatch, httpx.Response(200, text=ARCHIVE_CSV, request=httpx.Request("GET", planets.TAP_URL)))
    path = tmp_path / "exoplanets.csv"
    assert planets.download_planets(path) == path
    assert planets.download_planets(path) == path
    assert len(calls) == 1  # fresh, so no second download
    week_ago = time.time() - 8 * 86400
    os.utime(path, (week_ago, week_ago))
    planets.download_planets(path)
    assert len(calls) == 2


def test_old_copy_is_kept_when_offline(tmp_path, monkeypatch):
    fake_archive(monkeypatch, httpx.ConnectError("no internet"))
    path = write_csv(tmp_path)
    week_ago = time.time() - 8 * 86400
    os.utime(path, (week_ago, week_ago))
    assert planets.download_planets(path) == path
    assert planets.download_planets(tmp_path / "missing.csv") is None


def test_error_page_is_not_saved(tmp_path, monkeypatch):
    fake_archive(monkeypatch, httpx.Response(200, text="<html>error</html>", request=httpx.Request("GET", planets.TAP_URL)))
    assert planets.download_planets(tmp_path / "exoplanets.csv") is None
    assert list(tmp_path.iterdir()) == []


def test_endpoint(tmp_path, monkeypatch):
    path = write_csv(tmp_path)
    monkeypatch.setattr(main, "load_planets", lambda stars: planets.load_planets(stars, path=path))
    with TestClient(main.app) as client:
        data = client.get("/api/planets").json()
    # eps Eri, 51 Peg and GJ 876 are all in the real HYG catalog.
    assert {"eps Eri b", "51 Peg b", "GJ 876 b", "GJ 876 c"} <= set(data["name"])
    assert len(data["star_id"]) == data["count"]


def test_endpoint_offline_gives_an_empty_list(monkeypatch):
    monkeypatch.setattr(planets, "download_planets", lambda: None)  # no copy, no internet
    with TestClient(main.app) as client:
        assert client.get("/api/planets").json()["count"] == 0
