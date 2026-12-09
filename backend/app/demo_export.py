"""Write a static snapshot of the API, for a demo that needs no server.

GitHub Pages can only serve files, so the demo build of the frontend
(`VITE_DEMO=1`) reads these JSON files instead of calling /api. Run from the
backend folder, after `npm run build` with VITE_DEMO=1:

    python -m app.demo_export --out ../frontend/dist/demo-data --radius 300

The answers come from the real endpoints (through FastAPI's TestClient), so the
demo shows exactly what the app would. A nebula picture that can't be fetched
is left out (the cloud keeps its default colours), and without internet the
exoplanet file is empty. Any other endpoint that fails stops the export.
"""

import argparse
import json
import re
from pathlib import Path
from typing import Callable

# The endpoint each file stands in for. frontend/src/api.ts (demoPath) maps the
# same paths to the same file names, so keep the two in step.
FILES = {
    "stars.json": "/api/stars",
    "named.json": "/api/stars/named",
    "objects.json": "/api/objects",
    "planets.json": "/api/planets",
    "constellations.json": "/api/constellations",
}

SAFE_ID = re.compile(r"^[a-z0-9_-]+$")

# get(path, params) -> (HTTP status, body bytes)
Getter = Callable[[str, dict], tuple[int, bytes]]


def export_demo(get: Getter, out_dir: Path, radius_ly: float) -> dict:
    """Write the demo files into out_dir. Returns a short report of what was written."""
    out_dir.mkdir(parents=True, exist_ok=True)
    report: dict = {"radius_ly": radius_ly, "files": [], "images": [], "skipped": []}

    for name, path in FILES.items():
        # Only the stars inside the demo bubble, so every named star in the
        # search box has its neighbours drawn around it.
        params = {"max_dist_ly": radius_ly} if path.startswith("/api/stars") else {}
        status, body = get(path, params)
        if status != 200:
            raise RuntimeError(f"{path} answered {status}")
        data = json.loads(body)

        if name == "objects.json":
            data = [_with_exported_image(get, obj, out_dir, report) for obj in data]

        (out_dir / name).write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
        report["files"].append(name)

    return report


def _with_exported_image(get: Getter, obj: dict, out_dir: Path, report: dict) -> dict:
    """Save a nebula's picture next to the JSON, or drop the link if there isn't one."""
    if not obj.get("image"):
        return obj
    obj = dict(obj)
    oid = str(obj["id"])
    status, body = get(f"/api/objects/{oid}/image", {}) if SAFE_ID.match(oid) else (404, b"")
    if status == 200 and body:
        (out_dir / "images").mkdir(exist_ok=True)
        (out_dir / "images" / f"{oid}.jpg").write_bytes(body)
        report["images"].append(oid)
    else:
        # The cloud is still drawn, just in its default colours.
        del obj["image"]
        report["skipped"].append(f"image for {oid}")
    return obj


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--out", type=Path, required=True, help="Folder to write the files into")
    parser.add_argument("--radius", type=float, default=300, help="Stars within this many light years")
    args = parser.parse_args()
    if args.radius <= 0:
        parser.error("--radius must be more than 0")

    from fastapi.testclient import TestClient

    from .main import app

    with TestClient(app) as client:
        def get(path: str, params: dict) -> tuple[int, bytes]:
            resp = client.get(path, params=params)
            return resp.status_code, resp.content

        report = export_demo(get, args.out, args.radius)

    print(f"Wrote {', '.join(report['files'])} to {args.out}")
    print(f"Pictures: {len(report['images'])} saved, {len(report['skipped'])} skipped")


if __name__ == "__main__":
    main()
