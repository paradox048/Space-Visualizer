"""FastAPI server for the space visualizer.

Run from the backend folder:
    uvicorn app.main:app --reload
Then open http://127.0.0.1:8000/docs to try the endpoints in your browser.
"""

from contextlib import asynccontextmanager

import pandas as pd
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from .data import load_stars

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
