"""The backend can serve the built frontend, so the whole app runs from one command."""

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app import main


def app_with_frontend(dist):
    """A copy of the real app's routes, so mounting here doesn't change `main.app`."""
    test_app = FastAPI()
    test_app.router.routes.extend(r for r in main.app.router.routes if getattr(r, "name", "") != "frontend")
    return test_app, main.mount_frontend(test_app, dist)


def test_serves_the_built_site_and_keeps_the_api(tmp_path):
    (tmp_path / "index.html").write_text("<!doctype html><title>Space Visualizer</title>")
    (tmp_path / "assets").mkdir()
    (tmp_path / "assets" / "app.js").write_text("console.log('hi')")
    test_app, mounted = app_with_frontend(tmp_path)
    assert mounted
    client = TestClient(test_app)
    assert "Space Visualizer" in client.get("/").text
    assert client.get("/assets/app.js").text == "console.log('hi')"
    health = client.get("/api/health")  # the API still wins over the site
    assert health.headers["content-type"].startswith("application/json")


def test_no_build_means_api_only(tmp_path):
    test_app, mounted = app_with_frontend(tmp_path / "missing")
    assert not mounted
    assert TestClient(test_app).get("/").status_code == 404
