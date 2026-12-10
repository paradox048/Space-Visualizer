"""Tests for the all-sky backdrops. No internet: we build fake FITS files that
look like SkyView's (same projection and header), and check the maths."""

import io

import httpx
import numpy as np
import pytest
from astropy.io import fits
from fastapi.testclient import TestClient
from PIL import Image

from app import sky
from app.main import app


def fake_skyview_fits(spots: dict[tuple[float, float], float], width=360, height=180) -> bytes:
    """A whole-sky 'plate carree' FITS image, centred on RA 0 Dec 0 like
    SkyView's, that is 0 everywhere except bright spots at (ra, dec)."""
    header = fits.Header()
    header["CTYPE1"], header["CTYPE2"] = "RA---CAR", "DEC--CAR"
    header["CRVAL1"], header["CRVAL2"] = 0.0, 0.0
    header["CRPIX1"], header["CRPIX2"] = (width + 1) / 2, (height + 1) / 2
    header["CDELT1"], header["CDELT2"] = -360.0 / width, 180.0 / height  # RA grows to the left, as on the sky
    header["RADESYS"], header["EQUINOX"] = "FK5", 2000.0
    data = np.zeros((height, width), dtype=np.float32)
    from astropy.wcs import WCS

    wcs = WCS(header)
    for (ra, dec), value in spots.items():
        x, y = wcs.world_to_pixel_values(ra, dec)
        data[int(round(float(y))), int(round(float(x)))] = value
    buf = io.BytesIO()
    fits.PrimaryHDU(data, header).writeto(buf)
    return buf.getvalue()


def map_value(img: np.ndarray, ra: float, dec: float) -> float:
    h, w = img.shape[:2]
    col = int(ra / 360 * w)
    row = int((90 - dec) / 180 * h)
    return img[row, col]


def test_map_pixel_to_sky_corners():
    ra, dec = sky.map_pixel_to_sky(4, 2)
    assert ra[0, 0] == pytest.approx(45) and ra[0, -1] == pytest.approx(315)
    assert dec[0, 0] == pytest.approx(45) and dec[-1, 0] == pytest.approx(-45)


@pytest.mark.parametrize("ra,dec", [(90, 30), (270, -60), (10, 0), (350, 5)])
def test_resample_puts_spots_in_the_right_place(ra, dec):
    hdul = fits.open(io.BytesIO(fake_skyview_fits({(ra, dec): 100.0})))
    out = sky.resample(hdul[0], width=360, height=180)
    # The brightest pixel of our map must be at the same RA and Dec.
    row, col = np.unravel_index(np.nanargmax(out), out.shape)
    assert (col + 0.5) == pytest.approx(ra, abs=1.01)
    assert 90 - (row + 0.5) == pytest.approx(dec, abs=1.01)


def test_asinh_stretch_keeps_order_and_range():
    values = np.array([np.nan, 0.0, 1.0, 10.0, 100.0, 1000.0])
    out = sky.asinh_stretch(values, low_pct=0, high_pct=100)
    assert out[0] == 0.0  # missing data becomes black
    assert np.all(np.diff(out[1:]) > 0)  # brighter stays brighter
    assert out.min() >= 0 and out.max() == pytest.approx(1.0)
    # Faint things get lifted: 1% of the range (the value 10) comes out over 3% bright.
    assert out[3] > 0.03


def test_three_channels_make_colour():
    red = np.ones((2, 2))
    zero = np.zeros((2, 2))
    img = np.array(Image.open(io.BytesIO(sky.to_jpeg([red, zero, zero]))))
    assert img[..., 0].mean() > 200 and img[..., 2].mean() < 40


def mock_client(monkeypatch, handler):
    real = httpx.Client
    monkeypatch.setattr(sky.httpx, "Client", lambda **kw: real(transport=httpx.MockTransport(handler), **kw))


def test_builds_colour_sky_once_and_caches(tmp_path, monkeypatch):
    calls = []

    def handler(request):
        survey = request.url.params["Survey"]
        calls.append(survey)
        value = {"Mellinger-R": 100.0, "Mellinger-G": 1.0, "Mellinger-B": 1.0}[survey]
        return httpx.Response(200, content=fake_skyview_fits({(90, 30): value, (200, -10): 50.0}))

    mock_client(monkeypatch, handler)
    first = sky.get_sky_image("visible", sky_dir=tmp_path)
    second = sky.get_sky_image("visible", sky_dir=tmp_path)
    assert first == second and first.exists()
    assert calls == ["Mellinger-R", "Mellinger-G", "Mellinger-B"]  # nothing the second time
    img = np.array(Image.open(first))
    assert img.shape == (sky.MAP_HEIGHT, sky.MAP_WIDTH, 3)


def test_tries_the_other_spelling(tmp_path, monkeypatch):
    def handler(request):
        if request.url.params["Survey"] == "IRIS 100":
            return httpx.Response(200, content=b"<html>Unknown survey</html>")
        return httpx.Response(200, content=fake_skyview_fits({(0, 0): 1.0}))

    mock_client(monkeypatch, handler)
    assert sky.get_sky_image("infrared", sky_dir=tmp_path) is not None


def test_gives_up_quietly_when_skyview_is_down(tmp_path, monkeypatch):
    mock_client(monkeypatch, lambda request: httpx.Response(500))
    assert sky.get_sky_image("radio", sky_dir=tmp_path) is None
    assert not list(tmp_path.iterdir())  # nothing half-written in the cache


def test_endpoints(monkeypatch):
    monkeypatch.setattr("app.main.get_sky_image", lambda band: None)
    with TestClient(app) as client:
        bands = client.get("/api/sky").json()
        assert [b["id"] for b in bands] == ["visible", "infrared", "xray", "radio"]
        assert client.get("/api/sky/nope").status_code == 404
        assert client.get("/api/sky/radio").status_code == 503
