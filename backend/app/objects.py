"""Deep-sky objects: a hand-picked list of nebulas and black holes.

Unlike stars, there is no single tidy catalog for these, so we keep a small
list here. Positions are written the way astronomers publish them
("sexagesimal": hours/minutes/seconds and degrees/arcminutes/arcseconds),
and astropy turns them into 3D points, just like the stars in data.py.

Sources: black hole positions, distances and masses are from Wikipedia's
"List of nearest known black holes" (Dec 2026). Nebula values are rounded
textbook figures; distances to nebulas are uncertain by 10 to 20 percent.
"""

from dataclasses import dataclass

import astropy.units as u
from astropy.coordinates import SkyCoord

from .data import sky_to_cartesian

# Schwarzschild radius r = 2GM/c^2. For one solar mass that's about 2.95 km.
G = 6.674e-11  # m^3 kg^-1 s^-2
C = 2.998e8  # m/s
SUN_MASS_KG = 1.989e30


def schwarzschild_radius_km(mass_msun: float) -> float:
    """Radius of a black hole's event horizon, in kilometres."""
    return 2 * G * mass_msun * SUN_MASS_KG / C**2 / 1000


@dataclass(frozen=True)
class SkyObject:
    id: str
    name: str
    kind: str  # "nebula" or "black_hole"
    ra: str  # right ascension, e.g. "05h35m17s"
    dec: str  # declination, e.g. "-05d23m28s"
    dist_ly: float
    about: str
    size_ly: float = 0.0  # nebulas: rough width
    mass_msun: float = 0.0  # black holes: mass in Suns
    image_query: str = ""  # nebulas: what to search for in NASA's image library


CATALOG: list[SkyObject] = [
    # ---- Nebulas ----
    SkyObject("m42", "Orion Nebula", "nebula", "05h35m17s", "-05d23m28s", 1344, size_ly=24,
              image_query="Orion Nebula Hubble",
              about="The closest big star nursery to Earth. Visible to the naked eye as the middle 'star' of Orion's sword."),
    SkyObject("horsehead", "Horsehead Nebula", "nebula", "05h40m59s", "-02d27m30s", 1375, size_ly=3.5,
              image_query="Horsehead Nebula",
              about="A dark cloud of dust shaped like a horse's head, outlined by glowing gas behind it."),
    SkyObject("m1", "Crab Nebula", "nebula", "05h34m31.94s", "+22d00m52.2s", 6500, size_ly=11,
              image_query="Crab Nebula Hubble",
              about="The wreck of a star that exploded in 1054 AD. Chinese astronomers saw it in daylight for 23 days."),
    SkyObject("m16", "Eagle Nebula (Pillars of Creation)", "nebula", "18h18m48s", "-13d49m00s", 5700, size_ly=70,
              image_query="Pillars of Creation",
              about="Home of the Pillars of Creation: towers of gas and dust where new stars are forming."),
    SkyObject("m8", "Lagoon Nebula", "nebula", "18h03m37s", "-24d23m12s", 4100, size_ly=110,
              image_query="Lagoon Nebula Hubble",
              about="A giant cloud of glowing hydrogen in Sagittarius, lit up by young hot stars inside it."),
    SkyObject("m57", "Ring Nebula", "nebula", "18h53m35.08s", "+33d01m45s", 2570, size_ly=1.3,
              image_query="Ring Nebula",
              about="A dying Sun-like star that has puffed off its outer layers into a glowing ring."),
    SkyObject("ngc7293", "Helix Nebula", "nebula", "22h29m38.55s", "-20d50m13.6s", 655, size_ly=2.9,
              image_query="Helix Nebula",
              about="One of the closest planetary nebulas. It's what our Sun will look like in about 5 billion years."),
    SkyObject("ngc3132", "Southern Ring Nebula", "nebula", "10h07m01.76s", "-40d26m11.1s", 2500, size_ly=0.4,
              image_query="Southern Ring Nebula Webb",
              about="Another dying star, made famous by one of the James Webb Space Telescope's first images."),
    SkyObject("ngc3372", "Carina Nebula", "nebula", "10h45m08.5s", "-59d52m04s", 8500, size_ly=230,
              image_query="Carina Nebula",
              about="One of the biggest nebulas in our galaxy, home to Eta Carinae, a star that could explode any time."),
    # ---- Black holes ----
    SkyObject("gaia-bh1", "Gaia BH1", "black_hole", "17h28m41.09s", "-00d34m51.93s", 1560, mass_msun=9.78,
              about="The closest known black hole to Earth (2022). Found because it makes a Sun-like star wobble."),
    SkyObject("gaia-bh2", "Gaia BH2", "black_hole", "13h50m16.728s", "-59d14m20.42s", 3800, mass_msun=8.93,
              about="A quiet black hole orbited by a red giant star once every 1,277 days."),
    SkyObject("gaia-bh3", "Gaia BH3", "black_hole", "19h39m18.72s", "+14d55m54.2s", 1840, mass_msun=32.7,
              about="The heaviest black hole made from a single star known in our galaxy (2024)."),
    SkyObject("cyg-x1", "Cygnus X-1", "black_hole", "19h58m21.676s", "+35d12m05.78s", 7300, mass_msun=15,
              about="The first black hole ever confirmed (1971). It pulls gas off a giant blue star and glows in X-rays."),
    SkyObject("sgr-a", "Sagittarius A*", "black_hole", "17h45m40.0409s", "-29d00m28.118s", 25600, mass_msun=4_154_000,
              about="The supermassive black hole at the centre of the Milky Way. The Event Horizon Telescope photographed it in 2022."),
]

BY_ID = {o.id: o for o in CATALOG}


def parse_ra_dec(ra: str, dec: str) -> tuple[float, float]:
    """Turn '05h35m17s', '-05d23m28s' into (RA in hours, Dec in degrees)."""
    c = SkyCoord(ra, dec, frame="icrs")
    return c.ra.to_value(u.hourangle), c.dec.to_value(u.deg)


def objects_table() -> list[dict]:
    """Every object with its 3D position, ready to send as JSON."""
    out = []
    for o in CATALOG:
        ra_h, dec_d = parse_ra_dec(o.ra, o.dec)
        x, y, z = sky_to_cartesian([ra_h], [dec_d], [o.dist_ly])
        row = {
            "id": o.id,
            "name": o.name,
            "kind": o.kind,
            "about": o.about,
            "ra_hours": round(ra_h, 5),
            "dec_deg": round(dec_d, 5),
            "dist_ly": o.dist_ly,
            "x": round(float(x[0]), 3),
            "y": round(float(y[0]), 3),
            "z": round(float(z[0]), 3),
        }
        if o.kind == "nebula":
            row["size_ly"] = o.size_ly
            row["image"] = f"/api/objects/{o.id}/image"
        else:
            row["mass_msun"] = o.mass_msun
            row["schwarzschild_km"] = round(schwarzschild_radius_km(o.mass_msun), 2)
        out.append(row)
    return out
