# Sky backdrop challenges (TypeScript): painting the sky on a ball

Run them with `npm run challenge sky` from the `frontend` folder, and fill in
`challenges.ts`. Do the Python ones in `backend/challenges/sky/` first: they
make the map this reads.

## 1. `sceneToEquatorial(x, y, z)`

The scene turns the equatorial axes so north is up: `equatorialToScene` in
`src/astro.ts` maps equatorial `(x, y, z)` to scene `(x, z, -y)`. Write the
reverse.

- Hint: if scene y is equatorial z, then equatorial z is scene y. Do the same for the other two, and watch the minus sign.

## 2. `skyUv(x, y, z)`

For a direction in the scene, where in the sky map should we read the colour?
Return `[u, v]`, both 0..1: `u` is RA / 360 degrees, `v` is 0 at Dec -90 and 1
at Dec +90.

- Hint: normalise the direction, convert it with challenge 1, then RA = `atan2(y, x)` and Dec = `asin(z)`.
- Hint: `atan2` gives -π..π. RA must be 0..2π, so add 2π when it's negative.
- Where this is used: `skyUv` in `src/sky.ts`, and the same maths in GLSL in its fragment shader. Compare the two.

## 3. Shader playground (no tests)

In `src/sky.ts`:

1. Make the sky follow the camera's *rotation* too (copy `camera.quaternion` in `follow`). What goes wrong, and why does the sky have to stay still while you turn?
2. Comment out `tex.generateMipmaps = false;` and look closely at RA 0 (straight "behind" Orion from the Sun). What appears there, and why?
3. Tint the infrared sky red and the X-ray sky blue in the shader, using a new `uTint` uniform.
