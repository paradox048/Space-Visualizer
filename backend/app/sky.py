"""All-sky pictures from real telescope surveys, via NASA's SkyView.

SkyView (https://skyview.gsfc.nasa.gov) can cut a picture out of dozens of
sky surveys: visible light, infrared, X-ray, radio and more. We ask it for
the *whole* sky, as a FITS file (the file format telescopes use: a grid of
numbers plus a header that says which pixel looks where).

Then, for each band, we:
  1. read the FITS file with astropy, including its WCS ("World Coordinate
     System"), the part of the header that maps pixels to sky positions;
  2. resample it onto a simple map where x is right ascension (0h at the left
     edge) and y is declination (+90 at the top), so the frontend knows
     exactly where every pixel belongs;
  3. stretch the numbers into 0..255 brightness (sky data spans a huge range,
     so we use an asinh curve, like astronomers do);
  4. save it as a JPEG in backend/data/sky/, so it's only downloaded once.
"""

import io
from dataclasses import dataclass
from pathlib import Path

import httpx
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from PIL import Image

from .data import DATA_DIR, write_atomically

SKYVIEW_URL = "https://skyview.gsfc.nasa.gov/cgi-bin/images"
SKY_DIR = DATA_DIR / "sky"

# Size of the map we save: 2 pixels per degree is plenty for a backdrop.
MAP_WIDTH = 1440
MAP_HEIGHT = 720


@dataclass(frozen=True)
class Band:
    id: str
    label: str
    about: str
    # One survey name for a grey picture, or three (red, green, blue) for colour.
    # Each entry lists names to try in order, in case SkyView spells one differently.
    surveys: tuple[tuple[str, ...], ...]


BANDS: dict[str, Band] = {
    b.id: b
    for b in [
        Band("visible", "Visible light",
             "Axel Mellinger's photo mosaic of the whole sky, in colour: what your eyes would see from a very dark place.",
             (("Mellinger-R", "Mellinger Red"), ("Mellinger-G", "Mellinger Green"), ("Mellinger-B", "Mellinger Blue"))),
        Band("infrared", "Infrared (dust)",
             "IRAS at 100 microns: warm dust between the stars. The bright band is the Milky Way, where the dust is.",
             (("IRIS 100", "IRAS 100 micron"),)),
        Band("xray", "X-ray",
             "ROSAT's X-ray map of the whole sky: hot gas from exploded stars, and distant galaxies.",
             (("RASS-Cnt Broad", "RASS Background 1"),)),
        Band("radio", "Radio (408 MHz)",
             "Haslam's radio map: electrons spiralling in our galaxy's magnetic field.",
             (("408MHz",),)),
    ]
}


# ---------- 1. Downloading ----------

def fetch_fits(survey: str, client: httpx.Client) -> fits.HDUList:
    """Ask SkyView for the whole sky in one survey, as FITS."""
    params = {
        "Survey": survey,
        "Position": "0,0",  # centre of the picture: RA 0, Dec 0
        "Coordinates": "J2000",  # the same equatorial frame as our stars
        "Projection": "Car",  # "plate carree": a simple rectangular map
        "Size": "360,180",  # degrees: the whole sky
        "Pixels": f"{MAP_WIDTH},{MAP_HEIGHT}",
        "Return": "FITS",
    }
    resp = client.get(SKYVIEW_URL, params=params, timeout=180)
    resp.raise_for_status()
    if not resp.content.startswith(b"SIMPLE"):  # every FITS file starts with this word
        raise ValueError(f"SkyView did not send a FITS file for {survey!r}")
    return fits.open(io.BytesIO(resp.content))


def fetch_first(names: tuple[str, ...], client: httpx.Client) -> fits.HDUList:
    """Try each spelling of a survey name until one works."""
    last_error: Exception | None = None
    for name in names:
        try:
            return fetch_fits(name, client)
        except (httpx.HTTPError, ValueError, OSError) as err:
            last_error = err
    raise RuntimeError(f"No SkyView survey worked out of {names}: {last_error}")


# ---------- 2. Resampling onto a plain RA/Dec map ----------

def map_pixel_to_sky(width: int, height: int) -> tuple[np.ndarray, np.ndarray]:
    """RA (degrees, 0..360) and Dec (degrees, +90..-90) of every pixel centre
    in our output map. Row 0 is the top (Dec +90), column 0 is RA 0."""
    ra = (np.arange(width) + 0.5) / width * 360.0
    dec = 90.0 - (np.arange(height) + 0.5) / height * 180.0
    return np.meshgrid(ra, dec)  # two (height, width) arrays


def resample(hdu: fits.PrimaryHDU | fits.ImageHDU, width: int = MAP_WIDTH, height: int = MAP_HEIGHT) -> np.ndarray:
    """Look up, for every pixel of our map, which pixel of the survey image
    shows that part of the sky (nearest neighbour). NaN where there's no data."""
    data = np.asarray(hdu.data, dtype=np.float64)
    wcs = WCS(hdu.header).celestial
    ra, dec = map_pixel_to_sky(width, height)
    x, y = wcs.world_to_pixel_values(ra, dec)  # where each sky position falls in the survey image
    xi = np.round(x).astype(int)
    yi = np.round(y).astype(int)
    inside = (xi >= 0) & (xi < data.shape[1]) & (yi >= 0) & (yi < data.shape[0]) & np.isfinite(x) & np.isfinite(y)
    out = np.full((height, width), np.nan)
    out[inside] = data[yi[inside], xi[inside]]
    return out


# ---------- 3. Stretching numbers into brightness ----------

def asinh_stretch(values: np.ndarray, low_pct: float = 1.0, high_pct: float = 99.7, softness: float = 0.1) -> np.ndarray:
    """Map raw survey numbers to 0..1.

    The faint end is linear and the bright end is squashed (asinh is like a
    logarithm that behaves nicely near zero), so you can see faint dust and
    bright stars in the same picture. Percentiles ignore the odd crazy pixel.
    """
    finite = values[np.isfinite(values)]
    if finite.size == 0:
        return np.zeros_like(values)
    lo, hi = np.percentile(finite, [low_pct, high_pct])
    if hi <= lo:
        hi = lo + 1.0
    x = np.clip((values - lo) / (hi - lo), 0.0, 1.0)
    out = np.arcsinh(x / softness) / np.arcsinh(1.0 / softness)
    return np.nan_to_num(out, nan=0.0)


def to_jpeg(channels: list[np.ndarray]) -> bytes:
    """One stretched channel makes a grey picture; three make a colour one."""
    if len(channels) == 1:
        channels = channels * 3
    rgb = np.stack(channels, axis=-1)
    img = Image.fromarray((rgb * 255).round().astype(np.uint8))
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=88)
    return buf.getvalue()


# ---------- 4. Putting it together, with a cache ----------

def get_sky_image(band_id: str, sky_dir: Path = SKY_DIR) -> Path | None:
    """Path to the cached JPEG for a band, building it the first time.
    Returns None if the band is unknown or SkyView can't be reached."""
    band = BANDS.get(band_id)
    if band is None:
        return None
    path = sky_dir / f"{band.id}.jpg"
    if path.exists():
        return path
    try:
        with httpx.Client(follow_redirects=True) as client:
            channels = []
            for names in band.surveys:
                with fetch_first(names, client) as hdul:
                    channels.append(asinh_stretch(resample(hdul[0])))
    except (RuntimeError, OSError, ValueError) as err:
        print(f"Could not build the {band.id} sky: {err}")
        return None
    write_atomically(path, to_jpeg(channels))
    return path
