# Lesson 9: The real sky: FITS, WCS and stretching

PR: 26 (sky backdrop: real telescope surveys of the whole sky).

## The problem

Behind the stars, the app was black. The real sky isn't: there's the Milky
Way, dust, glowing gas. And the black hole lensing (step 3) only looks
impressive when there's something detailed behind it to bend. Telescopes have
mapped the whole sky in visible light, infrared, X-ray and radio. We want
those maps wrapped around the scene, lined up exactly with our stars.

## The idea: four steps from telescope to texture

`backend/app/sky.py` does it in four steps:

1. **Download** the whole sky in one survey from NASA's SkyView, as **FITS**.
2. **Resample** it onto a plain map: x is RA, y is Dec.
3. **Stretch** the raw numbers into 0..1 brightness.
4. **Save** a JPEG, cached, written atomically (lesson 2).

The frontend then paints that map on the inside of a huge ball around the
camera, with a shader that works out RA and Dec for every pixel on screen.

### FITS: the telescope file format

A FITS file is a grid of numbers (not colours: photon counts, temperatures,
whatever the instrument measures) plus a text header. Every FITS file starts
with the word `SIMPLE`, which `fetch_fits` checks, the same way lesson 2
checked for JPEG bytes:

```python
params = {
    "Survey": survey,
    "Position": "0,0",        # centre of the picture: RA 0, Dec 0
    "Coordinates": "J2000",   # the same equatorial frame as our stars
    "Projection": "Car",      # "plate carree": a simple rectangular map
    "Size": "360,180",        # degrees: the whole sky
    "Pixels": f"{MAP_WIDTH},{MAP_HEIGHT}",
    "Return": "FITS",
}
resp = client.get(SKYVIEW_URL, params=params, timeout=180)
if not resp.content.startswith(b"SIMPLE"):
    raise ValueError(...)
```

Colour (the visible band) is three surveys, red, green and blue, downloaded
separately and stacked. `fetch_first` tries a second spelling of each survey
name if the first fails, because SkyView's names have changed over the years.

### WCS: which pixel looks where?

Part of the FITS header is the **WCS** (World Coordinate System): the recipe
for turning pixel (x, y) into (RA, Dec), and back. We *asked* for a
rectangular RA/Dec map, but we don't trust that SkyView's pixel 0 is exactly
RA 0, or that RA runs left-to-right (on sky maps it usually runs right to
left, because you're looking up, not down). So we let astropy read the WCS
and look every pixel up properly:

```python
def map_pixel_to_sky(width, height):
    ra = (np.arange(width) + 0.5) / width * 360.0
    dec = 90.0 - (np.arange(height) + 0.5) / height * 180.0
    return np.meshgrid(ra, dec)

def resample(hdu, width=MAP_WIDTH, height=MAP_HEIGHT):
    data = np.asarray(hdu.data, dtype=np.float64)
    wcs = WCS(hdu.header).celestial
    ra, dec = map_pixel_to_sky(width, height)
    x, y = wcs.world_to_pixel_values(ra, dec)
    xi, yi = np.round(x).astype(int), np.round(y).astype(int)
    inside = (xi >= 0) & (xi < data.shape[1]) & (yi >= 0) & (yi < data.shape[0]) & np.isfinite(x) & np.isfinite(y)
    out = np.full((height, width), np.nan)
    out[inside] = data[yi[inside], xi[inside]]
    return out
```

- `+ 0.5`: the RA of a pixel is its **centre**, not its left edge.
- `meshgrid` turns a row of RAs and a column of Decs into two full grids.
- This goes **backwards**: for each pixel of *our* map, ask "where in the
  survey image is this?", and copy that value. Going forwards (for each
  survey pixel, where does it land?) leaves holes. This is how all image
  warping is done.
- `inside` is a **mask**: an array of True/False. `out[inside] = ...` only
  writes where it's True. No loops.

### Stretching: a huge range of brightness

Sky data spans an enormous range: the galactic centre can be thousands of
times brighter than the faint dust. Map it straight to 0..255 and you see one
bright spot on black. So:

```python
lo, hi = np.percentile(finite, [1.0, 99.7])
x = np.clip((values - lo) / (hi - lo), 0.0, 1.0)
out = np.arcsinh(x / softness) / np.arcsinh(1.0 / softness)
```

1. **Percentiles** instead of min and max: one crazy pixel can't ruin the scale.
2. **Linear** to 0..1, clipped.
3. **asinh**: straight for small values, like a logarithm for big ones. It
   lifts the faint end and squashes the bright end, so you see both. Dividing
   by `arcsinh(1/softness)` keeps 1 at 1. Smaller softness lifts the faint
   end more.

Astronomers use this exact stretch for colour pictures of galaxies.

## Build it: the sky ball

`frontend/src/sky.ts`. A sphere of radius 40,000 ly, seen from inside
(`side: THREE.BackSide`). Every frame it moves to the camera's position
(`follow(camera)`), so you can never fly closer to it: it looks infinitely
far away, like the real sky. It's drawn first (`renderOrder = -1000`) with
`depthTest` and `depthWrite` off, so it never hides a star.

The fragment shader asks, for each screen pixel, "which direction is this?"
Since the ball is centred on the camera, the vertex position *is* the
direction:

```glsl
vec3 d = normalize(vDirection);
vec3 eq = vec3(d.x, -d.z, d.y);           // scene -> equatorial axes
float ra = atan(eq.y, eq.x);              // -PI..PI
if (ra < 0.0) ra += 2.0 * PI;
float dec = asin(clamp(eq.z, -1.0, 1.0));
vec2 uv = vec2(ra / (2.0 * PI), 0.5 + dec / PI);
gl_FragColor = vec4(texture2D(uMap, uv).rgb * uBrightness, 1.0);
```

- `(d.x, -d.z, d.y)` undoes `equatorialToScene`'s `[x, z, -y]` from step 2.
- `atan(y, x)` is GLSL's `atan2`.
- Working out RA/Dec per pixel, instead of using the sphere's own texture
  coordinates, means the map lines up with the stars exactly, whatever the
  sphere's triangles look like.
- Mipmaps are off: at RA 0 the `u` jumps from 0.999 to 0, and the GPU would
  think the texture shrank enormously there and draw a seam.

The lensing pass (step 3) bends whatever was drawn, so it bends the sky too,
with no extra code. Hologram mode hides the sky, because a Pepper's ghost
needs a black background.

## Challenges

These were written with the feature, so they're in folders called `sky`.
Read their READMEs for the hints.

```powershell
cd backend
python -m pytest challenges/sky       # pixel_to_sky, linear_stretch, asinh_stretch, rgb_composite

cd ..\frontend
npm run challenge sky                 # sceneToEquatorial, skyUv, plus a shader playground
```

Do the Python ones first: they make the map that the TypeScript ones read.

## Check yourself

- Why does `resample` go from our map to the survey, and not the other way round?
- What would you see with a plain linear stretch from min to max?
- Why does the sky ball follow the camera's position, but not its rotation?
- Why is RA 0 a special place for the texture?
