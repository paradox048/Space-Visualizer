"""Tests for the nebulas and black holes (step 3)."""

import math

import httpx
from fastapi.testclient import TestClient

from app import images
from app.main import app
from app.objects import objects_table, schwarzschild_radius_km


def test_sun_schwarzschild_radius_is_about_3_km():
    assert abs(schwarzschild_radius_km(1) - 2.95) < 0.01


def test_positions_match_distances():
    for row in objects_table():
        r = math.dist((0, 0, 0), (row["x"], row["y"], row["z"]))
        assert abs(r - row["dist_ly"]) < 0.01 * row["dist_ly"], row["name"]


def test_galactic_centre_is_in_the_south():
    sgr = next(o for o in objects_table() if o["id"] == "sgr-a")
    # Dec -29 degrees: below the celestial equator, so z is negative.
    assert sgr["z"] < 0
    assert abs(sgr["dec_deg"] - (-29.0078)) < 0.001


def test_objects_endpoint():
    with TestClient(app) as client:
        data = client.get("/api/objects").json()
    kinds = {o["kind"] for o in data}
    assert kinds == {"nebula", "black_hole"}
    assert all("image" in o for o in data if o["kind"] == "nebula")
    assert all("schwarzschild_km" in o for o in data if o["kind"] == "black_hole")


def test_image_is_downloaded_once_then_cached(tmp_path, monkeypatch):
    calls = []

    def fake_handler(request: httpx.Request) -> httpx.Response:
        calls.append(str(request.url))
        if "search" in request.url.path:
            return httpx.Response(200, json={"collection": {"items": [
                {"links": [{"href": "https://images-assets.nasa.gov/image/x/x~thumb.jpg", "render": "image"}]}
            ]}})
        return httpx.Response(200, content=b"\xff\xd8fake-jpeg")

    real_client = httpx.Client
    monkeypatch.setattr(images.httpx, "Client", lambda **kw: real_client(transport=httpx.MockTransport(fake_handler), **kw))

    first = images.get_image("m1", "Crab Nebula", image_dir=tmp_path)
    second = images.get_image("m1", "Crab Nebula", image_dir=tmp_path)
    assert first == second and first.read_bytes() == b"\xff\xd8fake-jpeg"
    assert len(calls) == 2  # one search + one download, nothing the second time


def _fake_nasa(monkeypatch, handler):
    real_client = httpx.Client
    monkeypatch.setattr(images.httpx, "Client", lambda **kw: real_client(transport=httpx.MockTransport(handler), **kw))


def test_unexpected_search_reply_means_no_image(tmp_path, monkeypatch):
    replies = iter([
        httpx.Response(200, text="<html>not json</html>"),
        httpx.Response(200, json={"error": "something else"}),
        httpx.Response(200, json={"collection": {"items": [{"links": [{"render": "image"}]}]}}),
    ])
    _fake_nasa(monkeypatch, lambda request: next(replies))
    for _ in range(3):
        assert images.get_image("m1", "Crab Nebula", image_dir=tmp_path) is None
    assert list(tmp_path.iterdir()) == []


def test_html_instead_of_a_picture_is_not_cached(tmp_path, monkeypatch):
    def handler(request: httpx.Request) -> httpx.Response:
        if "search" in request.url.path:
            return httpx.Response(200, json={"collection": {"items": [
                {"links": [{"href": "https://images-assets.nasa.gov/image/x/x~thumb.jpg", "render": "image"}]}
            ]}})
        return httpx.Response(200, text="<html>Sign in to the Wi-Fi</html>", headers={"content-type": "text/html"})

    _fake_nasa(monkeypatch, handler)
    assert images.get_image("m1", "Crab Nebula", image_dir=tmp_path) is None
    assert list(tmp_path.iterdir()) == []


def test_image_endpoint_is_404_not_500_when_nasa_is_odd(tmp_path, monkeypatch):
    from app import main

    _fake_nasa(monkeypatch, lambda request: httpx.Response(200, text="not json"))
    # Use an empty cache folder, so a picture you already downloaded doesn't count.
    monkeypatch.setattr(main, "get_image", lambda oid, q: images.get_image(oid, q, image_dir=tmp_path))
    with TestClient(app) as client:
        nebula = next(o for o in client.get("/api/objects").json() if o["kind"] == "nebula")
        resp = client.get(f"/api/objects/{nebula['id']}/image")
    assert resp.status_code == 404


def test_write_atomically_leaves_no_temp_files(tmp_path):
    from app.data import write_atomically

    target = tmp_path / "sub" / "x.jpg"
    write_atomically(target, b"one")
    write_atomically(target, b"two")  # overwriting works, on Windows too
    assert target.read_bytes() == b"two"
    assert [p.name for p in target.parent.iterdir()] == ["x.jpg"]
