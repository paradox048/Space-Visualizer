"""NASA's Astronomy Picture of the Day (APOD), cached on disk.

APOD has a free API:
    https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY&date=2026-12-09

DEMO_KEY works without signing up but only allows a few requests an hour.
For more, get a free key at https://api.nasa.gov and set it before starting
the server (PowerShell):  $env:NASA_API_KEY = "your key"

Each day's answer is saved as backend/data/apod/<date>.json, so asking again
is instant and works offline.
"""

import json
import os
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import httpx

from .data import DATA_DIR, write_atomically

APOD_URL = "https://api.nasa.gov/planetary/apod"
APOD_DIR = DATA_DIR / "apod"
FIRST_APOD = date(1995, 6, 16)

# The fields we pass on to the frontend. NASA sends a few more.
FIELDS = ("date", "title", "explanation", "media_type", "url", "hdurl", "thumbnail_url", "copyright")


def apod_today() -> date:
    """APOD's "today". A new picture goes up around midnight US Eastern time
    (UTC-5), so before then it's still yesterday's picture."""
    return (datetime.now(timezone.utc) - timedelta(hours=5)).date()


def fetch_apod(day: date, client: httpx.Client, api_key: str) -> dict | None:
    """Ask NASA for one day's entry. None if it's not there or the reply is odd."""
    try:
        resp = client.get(
            APOD_URL,
            params={"api_key": api_key, "date": day.isoformat(), "thumbs": "true"},
            timeout=20,
        )
        resp.raise_for_status()
        data = resp.json()
    except (httpx.HTTPError, ValueError) as err:
        print(f"Could not fetch APOD for {day}: {err}")
        return None
    if not isinstance(data, dict) or not data.get("title") or not data.get("url"):
        return None
    return {k: data[k] for k in FIELDS if data.get(k)}


def get_apod(day: date | None = None, cache_dir: Path = APOD_DIR, api_key: str | None = None) -> dict | None:
    """One day's APOD (today by default), from the cache or from NASA.

    If today's picture isn't up yet, fall back to yesterday's.
    """
    api_key = api_key or os.environ.get("NASA_API_KEY") or "DEMO_KEY"
    days = [day] if day else [apod_today(), apod_today() - timedelta(days=1)]

    # Try each day in order: today first, and yesterday only if today's isn't
    # available. A cached copy wins, so we don't spend the DEMO_KEY allowance.
    with httpx.Client(follow_redirects=True) as client:
        for d in days:
            cached = cache_dir / f"{d.isoformat()}.json"
            if cached.exists():
                return json.loads(cached.read_text(encoding="utf-8"))
            entry = fetch_apod(d, client, api_key)
            if entry is None:
                continue
            cache_dir.mkdir(parents=True, exist_ok=True)
            # NASA's answer says which date it really is; cache under that.
            path = cache_dir / f"{entry.get('date', d.isoformat())}.json"
            write_atomically(path, json.dumps(entry).encode("utf-8"))
            return entry
    return None
