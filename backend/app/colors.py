"""Turn a star's B-V colour index into an RGB colour.

Astronomers measure colour as "B-V": how much brighter a star looks through a
blue filter than through a visual (yellow-green) filter. Small or negative
values are hot blue stars; large values are cool red stars.

We do it in two steps:
  1. B-V -> surface temperature in kelvin (Ballesteros' 2012 formula).
  2. Temperature -> RGB (Tanner Helland's fit to black-body colours).
"""

import numpy as np


def bv_to_kelvin(bv: np.ndarray) -> np.ndarray:
    """Ballesteros (2012): T = 4600 * (1/(0.92*BV + 1.7) + 1/(0.92*BV + 0.62))."""
    bv = np.clip(bv, -0.4, 2.0)  # outside this range the formula breaks down
    return 4600.0 * (1.0 / (0.92 * bv + 1.7) + 1.0 / (0.92 * bv + 0.62))


def kelvin_to_rgb(kelvin: np.ndarray) -> np.ndarray:
    """Approximate black-body colour. Returns an (N, 3) array of floats 0..1."""
    t = np.clip(kelvin, 1000.0, 40000.0) / 100.0

    # Red: full until ~6600 K, then fades.
    r = np.where(t <= 66, 255.0, 329.698727446 * np.power(np.maximum(t - 60, 1e-6), -0.1332047592))
    # Green: rises with temperature, then fades slowly above ~6600 K.
    g = np.where(
        t <= 66,
        99.4708025861 * np.log(t) - 161.1195681661,
        288.1221695283 * np.power(np.maximum(t - 60, 1e-6), -0.0755148492),
    )
    # Blue: none below ~1900 K, full above ~6600 K.
    b = np.where(
        t >= 66,
        255.0,
        np.where(t <= 19, 0.0, 138.5177312231 * np.log(np.maximum(t - 10, 1e-6)) - 305.0447927307),
    )
    rgb = np.stack([r, g, b], axis=1)
    return np.clip(rgb, 0, 255) / 255.0


def bv_to_rgb(bv: np.ndarray) -> np.ndarray:
    return kelvin_to_rgb(bv_to_kelvin(bv))
