"""Work out where a sky position is in 3D, for "Your own picture" in the app.

You type the position the way astronomers write it (or as plain numbers) and
the distance, and get back x, y, z in the same frame as the stars. This reuses
the same astropy code as everything else (`parse_ra_dec` style, then
`sky_to_cartesian` from data.py), so your picture lines up with the catalog.
"""

import astropy.units as u
from astropy.coordinates import SkyCoord

from .data import sky_to_cartesian


def parse_position(ra: str, dec: str) -> tuple[float, float]:
    """RA in hours and Dec in degrees, from either form:

    - astronomers' notation: "05h35m17s", "-05d23m28s" (or "05:35:17", "-05:23:28")
    - plain numbers: RA in hours ("5.588"), Dec in degrees ("-5.39")

    Raises ValueError if it can't make sense of them.
    """
    ra, dec = ra.strip(), dec.strip()
    try:
        ra_h, dec_d = float(ra), float(dec)
        c = SkyCoord(ra_h * u.hourangle, dec_d * u.deg, frame="icrs")
    except ValueError:
        try:
            c = SkyCoord(ra, dec, unit=(u.hourangle, u.deg), frame="icrs")
        except Exception as err:  # astropy raises several kinds of error here
            raise ValueError(f"Can't read the position {ra!r}, {dec!r}") from err
    return float(c.ra.to_value(u.hourangle)), float(c.dec.to_value(u.deg))


def place(ra: str, dec: str, dist_ly: float) -> dict:
    """The position as RA/Dec numbers plus x, y, z in light years."""
    ra_h, dec_d = parse_position(ra, dec)
    x, y, z = sky_to_cartesian([ra_h], [dec_d], [dist_ly])
    return {
        "ra_hours": round(ra_h, 6),
        "dec_deg": round(dec_d, 6),
        "dist_ly": dist_ly,
        "x": round(float(x[0]), 4),
        "y": round(float(y[0]), 4),
        "z": round(float(z[0]), 4),
    }
