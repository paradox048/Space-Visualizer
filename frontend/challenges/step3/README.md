# Step 3 challenges: bending light

Run them with `npm run challenge step3` from the `frontend` folder, and fill in
`challenges.ts`. There are Python challenges for this step too, in
`backend/challenges/step3/`. Do those first: they build the positions these use.

## 1. `lensSourceOffset(dx, dy, einsteinRadius)`

The lens equation, `β = θ − θE² / θ`. A pixel sits at offset `(dx, dy)` from
the black hole. Which offset in the un-bent picture should it copy its colour
from?

- Hint: θ is a 2D vector here. Work out `r² = dx² + dy²`, then scale both parts by `1 − θE² / r²`.
- Hint: don't divide by zero when the pixel is exactly on the centre.
- Where this is used: `src/lens.ts` and the fragment shader in `src/lensing.ts`. Compare yours with the GLSL version.

## 2. `magnification(theta, einsteinRadius)`

Lensing doesn't just move stars: it makes them brighter. For a point lens, an
image at angle θ is brightened by `|1 / (1 − (θE/θ)⁴)|`.

- Hint: it should be huge near the Einstein ring and close to 1 far away.
- Where this is used: not yet! Bonus: use it in the shader to brighten pixels near the ring.

## 3. `realEinsteinRadiusMas(massMsun, lensDistLy, sourceDistLy)`

The black holes in the app are drawn billions of times too big. How big is a
real Einstein ring? Return it in milliarcseconds (thousandths of 1/3600 of a degree).

    θE = sqrt( (4GM / c²) · (Ds − Dl) / (Dl · Ds) )      (in radians)

- Hint: use metres for everything. 1 light year = 9.461e15 m. G, c and the Sun's mass are in `backend/app/objects.py`.
- Hint: radians to degrees is `· 180 / π`, then degrees to arcseconds is `· 3600`.
- Check your answer: for Gaia BH1 lensing a star twice as far away, you should get about 9 milliarcseconds. That's like seeing a coin on the Moon. This is why nobody has photographed Gaia BH1.

## 4. Shader playground (no tests)

Open `src/lensing.ts` and try these one at a time:

1. Change the photon ring colour to blue.
2. Make the Einstein ring bigger by changing `EINSTEIN_PER_SHADOW` in `src/lens.ts`. What happens to the stars just outside the shadow?
3. Hard: draw a glowing accretion disk. Inside the shader, pixels where `abs(d.y) < uShadow * 0.15` and `r < uShadow * 3.0` could add an orange glow. It won't be physically right, but Interstellar's version isn't fully right either.

## Bonus

Sagittarius A* is 25,600 light years away, so the bubble of stars we load is
too faint to see from there, and the lensing has nothing to bend. Add a big,
faint background of random distant stars (a sphere of points, about 50,000 ly
across) so there's always something behind it.
