"""SPOILERS: answers to the sky backdrop challenges. Try them yourself first!"""

import numpy as np


def pixel_to_sky(col: int, row: int, width: int, height: int) -> tuple[float, float]:
    ra = (col + 0.5) / width * 360.0
    dec = 90.0 - (row + 0.5) / height * 180.0
    return ra, dec


def linear_stretch(values: np.ndarray, lo: float, hi: float) -> np.ndarray:
    x = np.clip((values - lo) / (hi - lo), 0.0, 1.0)
    return np.nan_to_num(x, nan=0.0)


def asinh_stretch(values: np.ndarray, lo: float, hi: float, softness: float = 0.1) -> np.ndarray:
    x = linear_stretch(values, lo, hi)
    return np.arcsinh(x / softness) / np.arcsinh(1.0 / softness)


def rgb_composite(red: np.ndarray, green: np.ndarray, blue: np.ndarray) -> np.ndarray:
    rgb = np.stack([red, green, blue], axis=-1)
    return (rgb * 255).round().astype(np.uint8)
