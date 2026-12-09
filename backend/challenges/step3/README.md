# Step 3 backend challenges: positions and black holes

Run with `python -m pytest challenges/step3`. No astropy or numpy allowed in
your answers: just the `math` module. The tests compare your results with
astropy, so you'll know when you match the professionals.

## 1. `parse_ra(text)` and `parse_dec(text)`

Astronomers write positions like `"05h35m17s"` and `"-05d23m28s"`. Turn them
into plain numbers: right ascension in hours, declination in degrees.

- Hint: 1 hour = 60 minutes = 3600 seconds, and the same for degrees, arcminutes and arcseconds.
- Hint: watch out for `"-00d34m51.93s"`. The minus sign belongs to the whole number, even though the degrees are 0.
- Hint: `re.fullmatch(r"([+-]?)(\d+)d(\d+)m([\d.]+)s", text)` gives you the pieces.
- Where this is used: `parse_ra_dec` in `app/objects.py` (which uses astropy).

## 2. `sky_to_xyz(ra_hours, dec_deg, dist)`

Do what astropy does in `app/data.py`, by hand: turn RA, Dec and distance into x, y, z.

- Hint: it's spherical coordinates. Convert RA to an angle first (24 hours = 360 degrees), and use radians.
- Hint: `x = d·cos(dec)·cos(ra)`, `y = d·cos(dec)·sin(ra)`, `z = d·sin(dec)`.
- Where this is used: every star and object position in the whole app.

## 3. `schwarzschild_radius_km(mass_msun)`

How big would the event horizon be? `r = 2GM / c²`.

- Hint: G = 6.674e-11, c = 2.998e8, one solar mass = 1.989e30 kg. The answer for the Sun is about 2.95 km.
- Where this is used: `/api/objects` sends `schwarzschild_km`, and the frontend uses the mass to size each black hole.

## 4. `angular_size_deg(size_ly, dist_ly)`

How big does a nebula look in the sky? Give the answer in degrees.

- Hint: picture a triangle from your eye to both edges of the nebula. Half the size, over the distance, is the tangent of half the angle.
- Check: the Moon is about 0.5 degrees across. The Orion Nebula (24 ly wide, 1344 ly away) is about twice that.
- Where this is used: nothing yet. Bonus: add `angular_size_deg` to each nebula in `/api/objects`.

## 5. `closest_pair(objects)`

Given a list of `(name, x, y, z)`, return the names of the two objects closest
to each other, in alphabetical order.

- Hint: two nested loops over every pair, and `math.dist`.
- Where this is used: nowhere yet. Try it on `objects_table()` and see if the answer surprises you.
