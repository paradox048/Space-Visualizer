"""Known exoplanets, from the NASA Exoplanet Archive, matched to our stars.

The archive answers SQL-like queries (called ADQL) over the web, and the
whole "Planetary Systems Composite" table is only about 6,000 rows. So, like
the star catalog in data.py, we download it once into backend/data/ and read
it from there. It is downloaded again when it's a week old, so newly found
planets show up; if that fails we keep using the old copy.

Try the query yourself in a browser:
    https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+pl_name,hostname+from+pscomppars&format=csv
"""

import time
from pathlib import Path

import httpx
import numpy as np
import pandas as pd

from .data import DATA_DIR

TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"
QUERY = (
    "select pl_name, hostname, hip_name, hd_name, pl_orbper, pl_rade, pl_bmasse, "
    "disc_year, discoverymethod from pscomppars"
)
PLANETS_CSV = DATA_DIR / "exoplanets.csv"
MAX_AGE_DAYS = 7


def download_planets(path: Path = PLANETS_CSV, max_age_days: float = MAX_AGE_DAYS) -> Path | None:
    """Make sure a recent copy of the planet table is on disk.

    Returns the file, or None if there is no copy and we can't download one.
    """
    if path.exists() and time.time() - path.stat().st_mtime < max_age_days * 86400:
        return path
    try:
        resp = httpx.get(TAP_URL, params={"query": QUERY, "format": "csv"}, timeout=60, follow_redirects=True)
        resp.raise_for_status()
        if not resp.text.startswith("pl_name"):
            raise ValueError(f"unexpected reply: {resp.text[:80]!r}")
    except (httpx.HTTPError, ValueError) as err:
        print(f"Could not download exoplanets: {err}")
        return path if path.exists() else None  # an old copy beats nothing
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".part")
    tmp.write_text(resp.text, encoding="utf-8")
    tmp.replace(path)
    return path


def _catalog_number(names: pd.Series, prefix: str) -> pd.Series:
    """'HIP 16537' -> 16537.0, anything else -> NaN."""
    found = names.fillna("").str.extract(rf"^{prefix}\s*(\d+)$", expand=False)
    return pd.to_numeric(found, errors="coerce")


def match_planets(planets: pd.DataFrame, stars: pd.DataFrame) -> pd.DataFrame:
    """Add a `star_id` column (HYG id) to each planet whose star we have.

    The archive and HYG rarely agree on proper names ("eps Eri" vs "Ran"), so
    we match on catalog numbers instead: Hipparcos first, then Henry Draper,
    then Gliese (the archive writes "GJ 876", HYG writes "Gl 876").
    """
    by_hip = stars.dropna(subset=["hip"]).drop_duplicates("hip").set_index("hip")["id"]
    by_hd = stars.dropna(subset=["hd"]).drop_duplicates("hd").set_index("hd")["id"]
    gl = stars["gl"].str.replace(r"^(Gl|GJ)\s*", "GJ ", regex=True)
    by_gl = stars.assign(gl=gl)[stars["gl"] != ""].drop_duplicates("gl").set_index("gl")["id"]

    star_id = _catalog_number(planets["hip_name"], "HIP").map(by_hip)
    star_id = star_id.fillna(_catalog_number(planets["hd_name"], "HD").map(by_hd))
    star_id = star_id.fillna(planets["hostname"].map(by_gl))

    out = planets.assign(star_id=star_id).dropna(subset=["star_id"])
    return out.astype({"star_id": int}).reset_index(drop=True)


def load_planets(stars: pd.DataFrame, path: Path | None = None) -> pd.DataFrame:
    """Planets around stars in our catalog. Empty if we have no planet table."""
    path = path or download_planets()
    columns = ["star_id", "pl_name", "hostname", "pl_orbper", "pl_rade", "pl_bmasse", "disc_year", "discoverymethod"]
    if path is None:
        return pd.DataFrame(columns=columns)
    planets = pd.read_csv(path)
    planets = match_planets(planets, stars)
    return planets[columns].sort_values(["star_id", "pl_orbper"]).reset_index(drop=True)


def planets_columns(planets: pd.DataFrame) -> dict:
    """The table as parallel arrays, like /api/stars. Missing numbers become null."""

    def nums(col, nd):
        return [None if np.isnan(v) else round(float(v), nd) for v in planets[col].astype(float)]

    return {
        "count": len(planets),
        "star_id": planets["star_id"].astype(int).tolist(),
        "name": planets["pl_name"].astype(str).tolist(),
        "host": planets["hostname"].astype(str).tolist(),
        "period_days": nums("pl_orbper", 3),
        "radius_earth": nums("pl_rade", 2),
        "mass_earth": nums("pl_bmasse", 2),
        "year": [None if np.isnan(v) else int(v) for v in planets["disc_year"].astype(float)],
        "method": planets["discoverymethod"].fillna("").astype(str).tolist(),
    }
