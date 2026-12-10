"""Download, clean and convert the HYG star catalog.

HYG combines the Hipparcos, Yale Bright Star and Gliese catalogs into one CSV
of ~120,000 stars. It already has x/y/z columns, but we compute positions
ourselves with astropy so you can see how sky coordinates become 3D points.
"""

import os
import tempfile
from pathlib import Path

import astropy.units as u
import httpx
import numpy as np
import pandas as pd
from astropy.coordinates import SkyCoord

from .colors import bv_to_rgb

HYG_URL = "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
RAW_CSV = DATA_DIR / "hygdata_v41.csv"

PARSEC_TO_LY = 3.26156

# Years in a "kyr" (a thousand years), the unit the time machine works in.
KYR = 1000

# HYG uses 100000 pc as a placeholder for "distance unknown".
UNKNOWN_DISTANCE_PC = 100_000


def write_atomically(path: Path, content: bytes) -> None:
    """Write a file so that nobody ever sees half of it.

    We write to a temporary file in the same folder, then rename it over the
    real name in one step. Each call gets its own temporary name, so two
    requests saving the same file at once can't trip over each other.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=path.name + ".", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(content)
        os.replace(tmp, path)
    except OSError:
        # On Windows the rename fails if another request has the file open.
        # Someone else has just saved the same thing, so that's fine.
        Path(tmp).unlink(missing_ok=True)
        if not path.exists():
            raise


def download_catalog(path: Path = RAW_CSV) -> Path:
    """Download the catalog once and keep it in backend/data/."""
    if path.exists():
        return path
    path.parent.mkdir(parents=True, exist_ok=True)
    print(f"Downloading HYG catalog to {path} (about 30 MB)...")
    tmp = path.with_suffix(".part")
    with httpx.stream("GET", HYG_URL, follow_redirects=True, timeout=120) as resp:
        resp.raise_for_status()
        with open(tmp, "wb") as f:
            for chunk in resp.iter_bytes():
                f.write(chunk)
    tmp.rename(path)
    return path


def sky_to_cartesian(ra_hours, dec_deg, dist_ly):
    """Convert right ascension / declination / distance into x, y, z.

    RA is like longitude on the sky (measured in hours, 24h = 360 degrees),
    Dec is like latitude. Together with distance they are spherical
    coordinates centred on the Sun, and astropy turns them into Cartesian ones.

    Axes (equatorial frame): +x points to RA 0h on the celestial equator,
    +z points to the north celestial pole.
    """
    coords = SkyCoord(
        ra=np.asarray(ra_hours) * u.hourangle,
        dec=np.asarray(dec_deg) * u.deg,
        distance=np.asarray(dist_ly) * u.lyr,
        frame="icrs",
    )
    cart = coords.cartesian
    return cart.x.to_value(u.lyr), cart.y.to_value(u.lyr), cart.z.to_value(u.lyr)


def load_stars(path: Path | None = None) -> pd.DataFrame:
    """Return a clean DataFrame with one row per star, distances in light years."""
    path = path or download_catalog()
    # hip, hd and gl are the star's number in other catalogs (Hipparcos,
    # Henry Draper, Gliese). planets.py uses them to find each star's planets.
    # vx, vy, vz are how fast each star moves, in parsecs per year (see time travel below).
    cols = ["id", "hip", "hd", "gl", "proper", "ra", "dec", "dist", "mag", "absmag", "spect", "ci", "con", "vx", "vy", "vz"]
    df = pd.read_csv(path, usecols=cols, low_memory=False)

    # Drop stars with no usable distance.
    df = df[(df["dist"] > 0) & (df["dist"] < UNKNOWN_DISTANCE_PC)].copy()

    df["dist_ly"] = df["dist"] * PARSEC_TO_LY
    df["x"], df["y"], df["z"] = sky_to_cartesian(df["ra"], df["dec"], df["dist_ly"])

    # Velocities, in light years per 1000 years. HYG gives them in parsecs per
    # year, in the same equatorial frame as x, y, z, measured from the Sun.
    # They come from each star's proper motion (how fast it crawls across the
    # sky) plus its radial velocity (toward or away from us, from the Doppler
    # shift). Stars with no radial velocity only get the sideways part.
    for c in ("vx", "vy", "vz"):
        df[c] = df[c].fillna(0.0) * PARSEC_TO_LY * KYR

    # Missing colour index -> assume a Sun-like 0.65 for drawing, but remember
    # it was a guess so the HR diagram can leave those stars out.
    df["ci_known"] = df["ci"].notna()
    df["ci"] = df["ci"].fillna(0.65)
    rgb = bv_to_rgb(df["ci"].to_numpy())
    df["r"], df["g"], df["b"] = rgb[:, 0], rgb[:, 1], rgb[:, 2]

    df["proper"] = df["proper"].fillna("")
    df["spect"] = df["spect"].fillna("")
    df["con"] = df["con"].fillna("")
    df["gl"] = df["gl"].fillna("")
    return df.reset_index(drop=True)
