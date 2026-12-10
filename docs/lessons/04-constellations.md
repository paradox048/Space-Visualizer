# Lesson 4: Constellation lines and the dot product

PR: 22 (draw constellation lines between the real stars in 3D).

## The problem

Constellation stick figures are drawn **on the sky**: each corner is just a
direction (RA and Dec), with no distance. The data we use (d3-celestial by
Olaf Frohn, in `backend/app/static_data/`) is like that. But our stars are in
3D. To draw Orion in 3D, each corner of the figure has to become a real star
with a real distance.

The payoff: from Earth the figures look normal. Fly 500 light years away and
Orion falls apart, because Betelgeuse (about 550 ly) and Rigel (about 860 ly)
only *look* close together.

## The idea: "closest on the sky" with vectors

For each corner, find the catalog star nearest to it on the sky. The obvious
way is to compare RA and Dec numbers, but that breaks in two places:

- **RA wraps around.** RA 359.9° and RA 0.1° are 0.2° apart, not 359.8°.
- **RA lines bunch up at the poles.** Near Polaris, 180° of RA can be 2° of
  real sky, like lines of longitude near the North Pole.

The fix is to turn every direction into a **unit vector**, an arrow of length
1 pointing at that spot on the sky:

```
x = cos(dec)·cos(ra),  y = cos(dec)·sin(ra),  z = sin(dec)
```

(It's the step 3 RA/Dec-to-xyz formula with distance 1.) Now there's no
wrap-around and no bunching; it's just arrows in 3D.

The angle between two unit vectors comes from the **dot product**:

```
a · b = ax·bx + ay·by + az·bz = cos(angle between them)
```

Same direction: 1. Right angles: 0. Opposite: -1. **The biggest dot product
is the closest star.** You don't even need `acos`: to check "within 0.25°",
compare the dot product with `cos(0.25°)`.

## Build it: matching in one go with numpy

`backend/app/constellations.py`:

```python
def unit_vectors(ra_deg: np.ndarray, dec_deg: np.ndarray) -> np.ndarray:
    ra, dec = np.radians(ra_deg), np.radians(dec_deg)
    return np.column_stack([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)])
```

That's `(n, 3)`: one row per direction. Then, for every corner and every
bright star at once:

```python
bright = stars[stars["mag"] <= FAINTEST_MAG].reset_index(drop=True)
star_dirs = unit_vectors(bright["ra"].to_numpy() * 15, bright["dec"].to_numpy())
cos_limit = np.cos(np.radians(MATCH_DEG))
# ...
dots = corner_dirs @ star_dirs.T
best = dots.argmax(axis=1)
found = dots[np.arange(len(corners)), best] >= cos_limit
```

`@` is matrix multiplication. `corner_dirs` is (corners × 3) and
`star_dirs.T` is (3 × stars), so `dots` is (corners × stars): every corner's
dot product with every star, in one line. About 700 corners × 9,000 bright
stars is 6 million dot products, and numpy does that in milliseconds.
`argmax(axis=1)` picks the best star in each row.

Why only bright stars (`mag <= 6.5`)? Figures are drawn between stars you can
see. Matching against all 120,000 would sometimes pick a faint star that
happens to sit 0.1° from the bright one.

Then each line of each figure becomes segments, skipping a piece if either
end has no match (a star too far away to have a distance) or both ends
matched the same star:

```python
for p, q in zip(line, line[1:]):
    a, b = row_of[p], row_of[q]
    if a is not None and b is not None and a != b:
        # keep segment a-b
```

`zip(line, line[1:])` is a handy idiom: it pairs each item with the next one.

The API sends both ends of every segment as x, y, z in parallel arrays.

## Build it: the frontend

`frontend/src/constellations.ts` puts the ends in one `Float32Array`, 6
numbers per segment, and draws them with `THREE.LineSegments`, which treats
every two points as a separate line:

```ts
out.set(equatorialToScene(cols.x1[i], cols.y1[i], cols.z1[i]), i * 6);
out.set(equatorialToScene(cols.x2[i], cols.y2[i], cols.z2[i]), i * 6 + 3);
```

`equatorialToScene` is the axis swap from step 2 (`[x, z, -y]`), because the
backend uses astronomers' axes (z towards the North Pole) and three.js uses
y-up. `opacity: 0.35` and `depthWrite: false` keep the lines faint and stop
them hiding stars behind them.

## Challenges

```powershell
cd backend
python -m pytest challenges/lesson4
```

Only the `math` module, no numpy, so you see every step.

1. **`unit_vector(ra_deg, dec_deg)`**.
2. **`angle_between_deg(a, b)`**. Dot product, then `acos`.
   - Hint: rounding can make the dot product 1.0000000002, and `acos` of that
     is an error. Clamp it to -1..1 first.
3. **`closest_star(corner, stars, max_deg)`**. Without `acos`: compare dot
   products with `cos(max_deg)`.
   - The test checks a corner at RA 359.95° matching a star at RA 0.05°.
4. **`segments(polyline, stars, max_deg)`**. The `zip(line, line[1:])` loop.

## Check yourself

- Why is the biggest dot product the smallest angle?
- Why is `cos(0.25°)` the limit, and not `0.25`?
- `dots` for 700 corners and 9,000 stars holds how many numbers? Roughly how much memory is that as 64-bit floats?
- Fly to Betelgeuse. Which constellation lines still look right, and why?
