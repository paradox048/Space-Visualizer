"""The static demo export, with a fake API so no catalog or network is needed."""

import json

import pytest

from app.demo_export import FILES, export_demo


def fake_api(image_ok: bool = True, fail: str | None = None):
    calls = []

    def get(path: str, params: dict):
        calls.append((path, params))
        if path == fail:
            return 503, b""
        answers = {
            "/api/stars": {"count": 1, "id": [1], "dist_ly": [4.2]},
            "/api/stars/named": [{"id": 1, "name": "Proxima", "dist_ly": 4.2}],
            "/api/objects": [
                {"id": "m42", "name": "Orion Nebula", "image": "/api/objects/m42/image"},
                {"id": "sgr_a", "name": "Sagittarius A*"},
            ],
            "/api/planets": {"count": 0, "star_id": []},
            "/api/constellations": {"count": 0, "name": []},
        }
        if path == "/api/objects/m42/image":
            return (200, b"\xff\xd8jpeg") if image_ok else (404, b"")
        return 200, json.dumps(answers[path]).encode()

    return get, calls


def test_writes_one_file_per_endpoint_and_the_pictures(tmp_path):
    get, calls = fake_api()
    report = export_demo(get, tmp_path, radius_ly=150)

    for name in FILES:
        assert (tmp_path / name).is_file()
    assert (tmp_path / "images" / "m42.jpg").read_bytes() == b"\xff\xd8jpeg"
    assert report["images"] == ["m42"]

    # The stars are cut to the demo bubble; the other endpoints take no radius.
    assert ("/api/stars", {"max_dist_ly": 150}) in calls
    assert ("/api/stars/named", {"max_dist_ly": 150}) in calls
    assert ("/api/objects", {}) in calls

    objects = json.loads((tmp_path / "objects.json").read_text())
    assert objects[0]["image"] == "/api/objects/m42/image"  # the frontend maps this to images/m42.jpg


def test_missing_picture_drops_the_link_instead_of_failing(tmp_path):
    get, _ = fake_api(image_ok=False)
    report = export_demo(get, tmp_path, radius_ly=300)
    objects = json.loads((tmp_path / "objects.json").read_text())
    assert "image" not in objects[0]
    assert report["skipped"] == ["image for m42"]
    assert not (tmp_path / "images").exists()


def test_a_failing_endpoint_stops_the_export(tmp_path):
    get, _ = fake_api(fail="/api/constellations")
    with pytest.raises(RuntimeError, match="/api/constellations answered 503"):
        export_demo(get, tmp_path, radius_ly=300)


def test_odd_object_ids_are_not_used_as_file_names(tmp_path):
    def get(path, params):
        if path == "/api/objects":
            return 200, json.dumps([{"id": "../evil", "image": "/x"}]).encode()
        assert "evil" not in path
        return 200, b"{}"

    report = export_demo(get, tmp_path, radius_ly=300)
    assert report["images"] == []
    assert list(tmp_path.rglob("*evil*")) == []
