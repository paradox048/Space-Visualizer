# Sky backdrop challenges (Python): turning telescope data into a picture

Run with `python -m pytest challenges/sky` from the `backend` folder, and fill
in `challenges/sky/challenges.py`. Use `numpy`, but not astropy. Read
`app/sky.py` first: it does all of this for real.

## 1. `pixel_to_sky(col, row, width, height)`

Our sky map is a rectangle: the left edge is RA 0, the right edge is RA 360,
the top is Dec +90 and the bottom is Dec -90. Which RA and Dec (in degrees)
is the *centre* of pixel `(col, row)`?

- Hint: the centre of pixel 0 is half a pixel in from the edge: `(col + 0.5) / width`.
- Hint: declination goes *down* as the row number goes up.
- Where this is used: `map_pixel_to_sky` in `app/sky.py`, which does every pixel at once with numpy.

## 2. `linear_stretch(values, lo, hi)` and `asinh_stretch(values, lo, hi, softness)`

Telescope data isn't brightness yet. It's measurements, which can be negative,
huge, or `nan` (no data). Turn them into 0..1:

- `linear_stretch`: `lo` becomes 0, `hi` becomes 1, everything in between in proportion, anything outside clipped, `nan` becomes 0.
- `asinh_stretch`: do the linear stretch first, then apply `asinh(x / softness) / asinh(1 / softness)`.

Hints: `np.clip`, `np.arcsinh`, `np.nan_to_num`. Then try both on a real survey and see why astronomers use asinh: faint dust shows up without the bright stars turning into white blobs.

## 3. `rgb_composite(red, green, blue)`

Three survey images, each already stretched to 0..1, become one colour
picture: a `(height, width, 3)` array of whole numbers from 0 to 255.

- Hint: `np.stack(..., axis=-1)`, then multiply, round and `astype(np.uint8)`.
- Where this is used: the "Visible light" sky is three Mellinger surveys (red, green and blue filters) combined exactly like this.

## Bonus

Add a fifth band to `BANDS` in `app/sky.py`. "H-Alpha Comp" (glowing hydrogen)
is a good one, or make a false-colour picture from three *different* bands,
say X-ray as blue, visible as green and infrared as red, like the famous
multi-wavelength NASA images.
