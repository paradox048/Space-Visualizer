"""Fetch nebula pictures from NASA's Image and Video Library, and cache them.

The library has a free search API with no key needed:
    https://images-api.nasa.gov/search?q=Crab%20Nebula&media_type=image

Each result links to a small preview picture. We download the first one once
and keep it in backend/data/images/, so the next request is instant and works
offline.
"""

from pathlib import Path

import httpx

from .data import DATA_DIR

SEARCH_URL = "https://images-api.nasa.gov/search"
IMAGE_DIR = DATA_DIR / "images"


def find_image_url(query: str, client: httpx.Client) -> str | None:
    """Return the preview URL of the first matching image, or None."""
    resp = client.get(SEARCH_URL, params={"q": query, "media_type": "image"}, timeout=20)
    resp.raise_for_status()
    for item in resp.json()["collection"]["items"]:
        for link in item.get("links", []):
            if link.get("render") == "image":
                # Links can contain spaces; httpx will encode them.
                return link["href"]
    return None


def get_image(object_id: str, query: str, image_dir: Path = IMAGE_DIR) -> Path | None:
    """Path to a cached JPEG for this object, downloading it the first time."""
    path = image_dir / f"{object_id}.jpg"
    if path.exists():
        return path
    try:
        with httpx.Client(follow_redirects=True) as client:
            url = find_image_url(query, client)
            if url is None:
                return None
            # Search results link to a small "~thumb" picture. A "~medium"
            # version usually exists too and looks much better up close.
            resp = client.get(url.replace("~thumb.", "~medium."), timeout=30)
            if resp.status_code != 200:
                resp = client.get(url, timeout=30)
            resp.raise_for_status()
    except httpx.HTTPError as err:
        print(f"Could not fetch image for {object_id}: {err}")
        return None
    image_dir.mkdir(parents=True, exist_ok=True)
    path.write_bytes(resp.content)
    return path
