# Step 2 challenges: the maths behind the star map

Run them with `npm run challenge step2` from the `frontend` folder, and fill in
`challenges.ts`. You can only use plain numbers and arrays: no three.js.

## 1. `absoluteMagnitude(apparentMag, distLy)`

`src/astro.ts` turns an absolute magnitude into an apparent one. Write the
reverse: given how bright a star *looks* and how far away it is, how bright is
it really?

- Hint: start from `m = M + 5 * log10(d / 10)` with `d` in parsecs, and solve for `M`.
- Hint: 1 parsec is 3.26156 light years.
- Where this is used: HYG gives us `absmag` already, but astronomers compute it exactly like this.

## 2. `lerp(a, b, t)` and `easeInOutCubic(t)`

`lerp` ("linear interpolation") slides from `a` to `b` as `t` goes from 0 to 1.
`easeInOutCubic` reshapes `t` so motion starts slow, speeds up, and slows down.

- Hint: `lerp` is one line: start at `a` and add a fraction of the gap.
- Hint: for `t < 0.5` use `4t³`. For the second half, mirror it: `1 - (-2t + 2)³ / 2`.
- Where this is used: `FlyCamera.update` in `src/flyCamera.ts` when you fly to a star.

## 3. `cross(a, b)` and `normalize(v)`

The cross product of two 3D vectors gives a third vector at right angles to
both. `normalize` scales a vector to length 1.

- Hint: `x = a.y*b.z - a.z*b.y`, then do the same pattern for y and z.
- Hint: length is `Math.sqrt(x² + y² + z²)`.
- Where this is used: `FlyCamera.applyRotation` builds the camera's "right" and "up" directions with cross products.

## 4. `forwardFromAngles(yaw, pitch)`

Turn the two head-turning angles into the direction you are looking.

- Hint: yaw 0, pitch 0 must give `[0, 0, -1]` (looking down -z).
- Hint: draw a circle on the floor for yaw first, then shrink it by `cos(pitch)` and lift by `sin(pitch)`.
- Where this is used: `forwardFromAngles` in `src/flyCamera.ts`. Try not to peek!

## 5. `projectToScreen(point, fovDeg, width, height)`

The heart of all 3D graphics. A camera sits at the origin looking down -z.
Where on a `width` x `height` screen does `point` show up? Return `[px, py]`
in pixels (0,0 is the top-left), or `null` if the point is behind the camera.

- Hint: the further away a point is, the closer to the centre it lands, so divide x and y by the distance in front of you (`-z`).
- Hint: `f = 1 / tan(fov / 2)` is how much the lens zooms. `fov` is the vertical field of view; divide x by the aspect ratio (`width / height`) too.
- Hint: that gives numbers from -1 to 1. Map them to pixels, and remember screen y grows downward.
- Where this is used: `src/picking.ts` calls three.js's `project()`, which does exactly this, to find the star under your mouse.

## Bonus

Change `lookSensitivity` in `src/flyCamera.ts` and add a key that rolls the
camera (tilting your head sideways). You'll need a third angle.
