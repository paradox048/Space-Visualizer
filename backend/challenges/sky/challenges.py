"""Sky backdrop challenges. Replace each `raise NotImplementedError` with your code.

Run the tests with:  python -m pytest challenges/sky
"""

import numpy as np  # noqa: F401  (you'll need it)


def pixel_to_sky(col: int, row: int, width: int, height: int) -> tuple[float, float]:
    """(RA, Dec) in degrees of the centre of one pixel of the sky map."""
    raise NotImplementedError("challenge 1")


def linear_stretch(values: np.ndarray, lo: float, hi: float) -> np.ndarray:
    """lo -> 0, hi -> 1, clipped, nan -> 0."""
    raise NotImplementedError("challenge 2")


def asinh_stretch(values: np.ndarray, lo: float, hi: float, softness: float = 0.1) -> np.ndarray:
    """Linear stretch, then an asinh curve that lifts the faint end."""
    raise NotImplementedError("challenge 2")


def rgb_composite(red: np.ndarray, green: np.ndarray, blue: np.ndarray) -> np.ndarray:
    """Three 0..1 images -> one (height, width, 3) array of uint8."""
    raise NotImplementedError("challenge 3")
