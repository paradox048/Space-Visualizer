"""FastAPI server for the space visualizer.

Run from the backend folder:
    uvicorn app.main:app --reload
Then open http://127.0.0.1:8000/docs to try the endpoints in your browser.

If the frontend has been built (`npm run build` in frontend/), this server
also serves it, so http://127.0.0.1:8000 is the whole app from one command.
"""

import os
from contextlib import asynccontextmanager
from pathlib import Path
from datetime import date

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import apod
from .constellations import constellation_segments
from .data import load_stars
from .images import get_image
from .planets import load_planets, planets_columns
from .place import place
from .objects import BY_ID, objects_table
from .sky import BANDS, get_sky_image

STATE: dict[str, pd.DataFrame] = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load the catalog once when the server starts, not on every request.
    STATE["stars"] = load_stars()
    print(f"Loaded {len(STATE['stars']):,} stars")
    yield
    STATE.clear()


app = FastAPI(title="Space Visualizer API", lifespan=lifespan)

# The Vite dev server (step 2) runs on port 5173 and needs permission to call us.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"ok": True, "stars": len(STATE.get("stars", []))}


@app.get("/api/stars")
def stars(
    max_dist_ly: float = Query(1000, gt=0, description="Only stars closer than this, in light years"),
    max_mag: float = Query(21, description="Only stars brighter than this apparent magnitude (smaller = brighter)"),
    limit: int = Query(200_000, gt=0, le=200_000),
):
    """Stars as parallel arrays ("columnar" JSON).

    Sending {"x": [...], "y": [...]} instead of a list of objects is much
    smaller and maps straight onto three.js BufferAttributes in step 2.
    """
    df = STATE["stars"]
    sel = df[(df["dist_ly"] <= max_dist_ly) & (df["mag"] <= max_mag)]
    sel = sel.nsmallest(limit, "dist_ly") if len(sel) > limit else sel

    def r(col, nd=3):
        return sel[col].round(nd).tolist()

    return {
        "count": len(sel),
        "units": "light years, equatorial frame (+z = north celestial pole)",
        "id": sel["id"].tolist(),
        "name": sel["proper"].tolist(),
        "x": r("x"),
        "y": r("y"),
        "z": r("z"),
        "dist_ly": r("dist_ly", 2),
        "mag": r("mag", 2),
        "absmag": r("absmag", 2),
        "r": r("r"),
        "g": r("g"),
        "b": r("b"),
        "spect": sel["spect"].tolist(),
        "con": sel["con"].tolist(),
        # B-V colour index (bluer stars are smaller), for the HR diagram.
        # null when the catalog doesn't know it.
        "ci": [round(c, 3) if known else None for c, known in zip(sel["ci"], sel["ci_known"])],
        # Velocity in light years per 1000 years, for the time machine.
        "vx": r("vx", 5),
        "vy": r("vy", 5),
        "vz": r("vz", 5),
    }


@app.get("/api/stars/named")
def named_stars(max_dist_ly: float = Query(1000, gt=0)):
    """Just the stars with a proper name (Sirius, Vega, ...), handy for labels."""
    df = STATE["stars"]
    sel = df[(df["proper"] != "") & (df["dist_ly"] <= max_dist_ly)]
    return [
        {"id": int(row.id), "name": row.proper, "x": round(row.x, 3), "y": round(row.y, 3), "z": round(row.z, 3),
         "dist_ly": round(row.dist_ly, 2), "mag": row.mag}
        for row in sel.itertuples()
    ]


@app.get("/api/objects")
def objects():
    """Nebulas and black holes, with 3D positions in the same frame as the stars."""
    return objects_table()


@app.get("/api/objects/{object_id}/image")
def object_image(object_id: str):
    """A picture of a nebula from NASA's image library (cached after the first time)."""
    obj = BY_ID.get(object_id)
    if obj is None or not obj.image_query:
        raise HTTPException(404, "No image for this object")
    path = get_image(obj.id, obj.image_query)
    if path is None:
        raise HTTPException(404, "Could not fetch an image from NASA right now")
    return FileResponse(path, media_type="image/jpeg")


@app.get("/api/sky")
def sky_bands():
    """The all-sky backdrops you can pick, from real telescope surveys."""
    return [{"id": b.id, "label": b.label, "about": b.about, "image": f"/api/sky/{b.id}"} for b in BANDS.values()]


@app.get("/api/sky/{band_id}")
def sky_image(band_id: str):
    """A whole-sky picture in one band, from NASA's SkyView (built once, then cached).

    The picture is a plain map: x is right ascension (0h at the left edge,
    increasing to the right), y is declination (+90 at the top).
    """
    if band_id not in BANDS:
        raise HTTPException(404, "Unknown band")
    path = get_sky_image(band_id)
    if path is None:
        raise HTTPException(503, "Could not get this sky from NASA's SkyView right now")
    return FileResponse(path, media_type="image/jpeg")


@app.get("/api/apod")
def astronomy_picture_of_the_day(day: date | None = Query(None, alias="date", description="YYYY-MM-DD, default today")):
    """NASA's Astronomy Picture of the Day, cached after the first time."""
    if day is not None and not (apod.FIRST_APOD <= day <= apod.apod_today()):
        raise HTTPException(400, f"APOD runs from {apod.FIRST_APOD} to today")
    entry = apod.get_apod(day)
    if entry is None:
        raise HTTPException(503, "Could not reach NASA's APOD service right now")
    return entry


@app.get("/api/planets")
def planets():
    """Known exoplanets around stars in our catalog, as parallel arrays like /api/stars.

    The planet table is downloaded the first time this is asked for (not at
    startup), so the server starts quickly even without internet.
    """
    if "planets" not in STATE:
        table = load_planets(STATE["stars"])
        if table.empty:
            # Don't remember an empty answer: try again next time.
            return planets_columns(table)
        STATE["planets"] = table
    return planets_columns(STATE["planets"])


@app.get("/api/place")
def place_in_3d(
    ra: str = Query(..., description='Right ascension, like "05h35m17s" or hours as a number'),
    dec: str = Query(..., description='Declination, like "-05d23m28s" or degrees as a number'),
    dist_ly: float = Query(..., gt=0, le=1e7, description="Distance in light years"),
):
    """Where a sky position is in 3D, for placing your own pictures."""
    try:
        return place(ra, dec, dist_ly)
    except ValueError as err:
        raise HTTPException(400, str(err))


@app.get("/api/constellations")
def constellations():
    """Constellation stick figures as pairs of real stars with x, y, z, so they can be drawn in 3D."""
    if "constellations" not in STATE:
        STATE["constellations"] = constellation_segments(STATE["stars"])
    return STATE["constellations"]


# ---------- The built frontend ----------

# Where `npm run build` puts the finished site. Set FRONTEND_DIST to use another folder.
FRONTEND_DIST = Path(os.environ.get("FRONTEND_DIST", Path(__file__).resolve().parents[2] / "frontend" / "dist"))


def mount_frontend(target: FastAPI, dist: Path) -> bool:
    """Serve the built frontend at / if it exists. Returns whether it did.

    This has to come after every /api route: FastAPI checks routes in order,
    and the site at / would otherwise answer for everything.
    """
    if not (dist / "index.html").is_file():
        return False
    target.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
    return True


if mount_frontend(app, FRONTEND_DIST):
    print(f"Serving the built frontend from {FRONTEND_DIST}")
