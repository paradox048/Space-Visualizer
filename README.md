# Space Visualizer

A 3D map of real stars you can fly through, built in two parts:

- `backend/`: Python + FastAPI. Downloads the HYG star catalog, cleans it, and serves it as JSON.
- `frontend/`: TypeScript + three.js (step 2, coming next).

## Run the backend on Windows

You need Python 3.11 or newer (`python --version` in PowerShell to check).

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1      # if blocked: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The first start downloads the catalog (about 30 MB) into `backend/data/`. Then open:

- http://127.0.0.1:8000/docs for an interactive page where you can try every endpoint
- http://127.0.0.1:8000/api/stars?max_dist_ly=20 for the stars within 20 light years

Run the tests with `python -m pytest` from the `backend` folder.

## Endpoints

| Endpoint | What it returns |
| --- | --- |
| `GET /api/health` | `{ok, stars}` with the number of stars loaded |
| `GET /api/stars?max_dist_ly=&max_mag=&limit=` | Stars as parallel arrays: `x, y, z` (light years), `r, g, b` (colour 0..1), `mag`, `name`, ... |
| `GET /api/stars/named` | Only the stars with a proper name, for labels |

## Things to read in the code

- `app/data.py` `sky_to_cartesian`: how right ascension, declination and distance become x, y, z.
- `app/colors.py`: how a star's B-V colour index becomes a temperature and then an RGB colour.
- `app/main.py`: why the API sends columns of numbers instead of a list of objects.

## Try this yourself

1. Add a `min_dist_ly` filter to `/api/stars`.
2. Add `/api/stars/{id}` that returns one star with all its columns.
3. Change `bv_to_kelvin` to print the temperature of Sirius, Betelgeuse and the Sun. Do they match what you can look up?
