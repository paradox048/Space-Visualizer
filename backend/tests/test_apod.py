"""Tests for NASA's Astronomy Picture of the Day (step 5). No internet needed:
a fake httpx transport plays NASA's part."""

import functools
import json
from datetime import date, timedelta

import httpx
from fastapi.testclient import TestClient

from app import apod
from app.main import app

ENTRY = {
    "date": "2026-12-08",
    "title": "The Horsehead Nebula",
    "explanation": "A dark cloud of dust shaped like a horse's head.",
    "media_type": "image",
    "url": "https://apod.nasa.gov/apod/image/2612/horsehead.jpg",
    "service_version": "v1",
}


def fake_nasa(monkeypatch, handler):
    calls = []

    def recording(request: httpx.Request) -> httpx.Response:
        calls.append(dict(request.url.params))
        return handler(request)

    real_client = httpx.Client
    monkeypatch.setattr(apod.httpx, "Client", lambda **kw: real_client(transport=httpx.MockTransport(recording), **kw))
    return calls


def test_downloaded_once_then_cached(tmp_path, monkeypatch):
    calls = fake_nasa(monkeypatch, lambda r: httpx.Response(200, json=ENTRY))
    day = date(2026, 12, 8)
    first = apod.get_apod(day, cache_dir=tmp_path, api_key="KEY")
    second = apod.get_apod(day, cache_dir=tmp_path, api_key="KEY")
    assert first == second
    assert first["title"] == "The Horsehead Nebula"
    assert "service_version" not in first  # only the fields we use
    assert len(calls) == 1
    assert calls[0]["api_key"] == "KEY" and calls[0]["date"] == "2026-12-08"
    assert json.loads((tmp_path / "2026-12-08.json").read_text())["title"] == ENTRY["title"]


def test_falls_back_to_yesterday_when_today_is_not_up(tmp_path, monkeypatch):
    today = apod.apod_today()
    yesterday = today - timedelta(days=1)

    def handler(request):
        if request.url.params["date"] == today.isoformat():
            return httpx.Response(404, json={"msg": "No data available for date"})
        return httpx.Response(200, json={**ENTRY, "date": yesterday.isoformat()})

    fake_nasa(monkeypatch, handler)
    assert apod.get_apod(cache_dir=tmp_path)["date"] == yesterday.isoformat()


def test_nothing_cached_when_nasa_is_down_or_odd(tmp_path, monkeypatch):
    replies = iter([httpx.Response(500), httpx.Response(200, text="<html>Wi-Fi sign in</html>"),
                    httpx.Response(200, json={"error": "rate limited"})])
    fake_nasa(monkeypatch, lambda r: next(replies))
    assert apod.get_apod(date(2026, 12, 8), cache_dir=tmp_path) is None  # 500
    assert apod.get_apod(date(2026, 12, 8), cache_dir=tmp_path) is None  # HTML
    assert apod.get_apod(date(2026, 12, 8), cache_dir=tmp_path) is None  # no title
    assert list(tmp_path.iterdir()) == []


def test_endpoint(tmp_path, monkeypatch):
    fake_nasa(monkeypatch, lambda r: httpx.Response(200, json=ENTRY))
    monkeypatch.setattr(apod, "get_apod", functools.partial(apod.get_apod, cache_dir=tmp_path))
    with TestClient(app) as client:
        assert client.get("/api/apod?date=2026-12-08").json()["title"] == ENTRY["title"]
        assert client.get("/api/apod?date=1990-01-01").status_code == 400
        assert client.get("/api/apod?date=not-a-date").status_code == 422


def test_endpoint_is_503_when_nasa_is_unreachable(tmp_path, monkeypatch):
    def handler(request):
        raise httpx.ConnectError("no internet")

    fake_nasa(monkeypatch, handler)
    monkeypatch.setattr(apod, "get_apod", functools.partial(apod.get_apod, cache_dir=tmp_path))
    with TestClient(app) as client:
        assert client.get("/api/apod").status_code == 503


def test_a_cached_yesterday_does_not_hide_today(tmp_path, monkeypatch):
    today = apod.apod_today()
    yesterday = today - timedelta(days=1)
    (tmp_path / f"{yesterday.isoformat()}.json").write_text(json.dumps({**ENTRY, "date": yesterday.isoformat()}))
    calls = fake_nasa(monkeypatch, lambda r: httpx.Response(200, json={**ENTRY, "date": today.isoformat()}))
    assert apod.get_apod(cache_dir=tmp_path)["date"] == today.isoformat()
    assert len(calls) == 1
