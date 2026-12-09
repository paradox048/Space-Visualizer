# Lesson 6: Your own picture in 3D

PR: 19 (place your own picture in 3D).

## The problem

You take a photo of the Orion Nebula through a telescope (or download one).
You want it in the 3D map, at the right place, like the built-in nebulas.
That needs:

1. The picture, shown in the browser.
2. Where it is: RA, Dec and distance, typed by you.
3. x, y, z from those, the same way the backend does for everything else.

And a privacy promise: **the picture never leaves your computer.**

## The idea: blob URLs

When you pick a file in an `<input type="file">`, the browser gives you a
`File` object. You can't put a `File` in a texture directly, but you can ask
the browser for a temporary address for it:

```ts
const url = URL.createObjectURL(file); // "blob:http://127.0.0.1:5173/6f1c..."
```

That address only works in this tab, until it's closed or reloaded. Anything
that loads from a URL (an `<img>`, three.js's `TextureLoader`) can use it. No
upload, no server storage.

`frontend/src/ownPicture.ts`:

```ts
export async function ownPictureObject(form: OwnPictureForm): Promise<SkyObject> {
  if (!form.file.type.startsWith("image/")) throw new Error("That file isn't a picture.");
  if (!(form.widthLy > 0)) throw new Error("The width must be more than 0 light years.");
  const where = await fetchPlacement(form.ra, form.dec, form.distLy);
  count += 1;
  return {
    id: `own-${count}`,
    name: form.name.trim() || `My picture ${count}`,
    kind: "nebula",
    // ...position from the backend...
    size_ly: form.widthLy,
    image: URL.createObjectURL(form.file),
  };
}
```

The trick: it returns a normal `SkyObject` with `kind: "nebula"`. Everything
else (the photo plane, the 3D cloud from lesson 5, flying to it, the
hologram) already works for nebulas, so your picture gets all of it for free.

Note `!(form.widthLy > 0)` rather than `form.widthLy <= 0`: if the box is
empty, `widthLy` is `NaN`, and *every* comparison with NaN is false. So
`NaN <= 0` is false (it would pass), but `!(NaN > 0)` is true (it's caught).

## The idea: one place does the maths

Only the *position* goes to the backend: `GET /api/place?ra=...&dec=...&dist_ly=...`.
Why not do the RA/Dec-to-xyz maths in the browser? Because the backend already
does it with astropy for every star, and if the two ever disagreed slightly,
your picture would sit in a slightly different sky from the stars. One
source of truth.

## Build it: reading positions people type

People write positions in different ways. `backend/app/place.py` accepts
both:

- astronomers' notation: `05h35m17s`, `-05d23m28s`, or `05:35:17`, `-05:23:28`
- plain numbers: RA in hours `5.588`, Dec in degrees `-5.39`

```python
def parse_position(ra: str, dec: str) -> tuple[float, float]:
    ra, dec = ra.strip(), dec.strip()
    try:
        ra_h, dec_d = float(ra), float(dec)
    except ValueError:
        ra_h = dec_d = None
    if ra_h is not None and dec_d is not None:
        # Plain numbers. float() also accepts "nan" and "inf", so check the range.
        if not (math.isfinite(ra_h) and 0 <= ra_h < 24 and math.isfinite(dec_d) and -90 <= dec_d <= 90):
            raise ValueError("Right ascension must be 0 to 24 hours, and declination -90 to 90 degrees")
        c = SkyCoord(ra_h * u.hourangle, dec_d * u.deg, frame="icrs")
    else:
        try:
            c = SkyCoord(ra, dec, unit=(u.hourangle, u.deg), frame="icrs")
        except Exception as err:  # astropy raises several kinds of error here
            raise ValueError(f"Can't read the position {ra!r}, {dec!r}") from err
    return float(c.ra.to_value(u.hourangle)), float(c.dec.to_value(u.deg))
```

Things to notice:

- **Try the simple form first.** If `float()` works on both, they're plain numbers.
- **`float("nan")` works!** So does `float("inf")`. Without `math.isfinite`,
  typing `nan` would put your picture nowhere and break the camera.
- **One kind of error out.** astropy can raise several kinds of exception.
  We turn them all into `ValueError` with a readable message, and `main.py`
  turns `ValueError` into a 400 response that the form shows you.
- `raise ... from err` keeps the original error attached, for debugging.

`place()` then uses the same `sky_to_cartesian` as the star catalog.

## Challenges

```powershell
cd backend
python -m pytest challenges/lesson6
```

No astropy this time: `math` and `re`.

1. **`parse_plain(ra, dec)`**: plain numbers, range-checked. `None` if
   they're not numbers; `ValueError` if they're out of range, NaN or infinite.
2. **`parse_sexagesimal(text)`**: `"05h35m17s"`, `"-05d23m28s"`, `"05:35:17"`.
   - Hint: `re.fullmatch(r"([+-]?)(\d+)[hd:](\d+)[m:]([\d.]+)s?", text)`.
   - Hint: the minus sign applies to the whole number. `-00:34:51.93` is negative.
3. **`parse_position(ra, dec)`**: plain first, then sexagesimal, then check
   the range either way. The tests compare you with the real astropy version.

## Check yourself

- Where does your picture's data go when you click "Place it"? Where doesn't it go?
- What happens to a blob URL when you reload the page?
- Why is `!(x > 0)` safer than `x <= 0` for a number from a form?
- Why does the backend, not the browser, turn RA/Dec into x, y, z?
