# Lesson 5: 3D nebula clouds and lensing in the hologram

PRs: 17 (nebulas get a 3D cloud of glowing dots), 8 (bend light around black
holes in hologram mode).

## The problem

A nebula in step 3 was a flat photo on a square, turned to face the Sun.
Look at it from the side and it vanishes: a square seen edge-on is a line.
The hologram's side views look at things from the side all the time.

And in hologram mode, black holes were plain black balls, because the
lensing shader only drew to the screen, not into the hologram's four views.

## The idea: make up a believable depth

A photo tells us nothing about how deep a nebula is. So, like planetarium
shows do, we invent a plausible one: a few hundred glowing dots spread in
clumps in front of and behind the photo. Each dot takes the colour of the
photo at the spot it sits over. From Earth the dots line up with the picture;
from the side they still look like gas. (The README says plainly that this
is an artistic reconstruction, not measured data.)

Three small ideas make it work.

### 1. Random, but the same every time

`Math.random()` would give the Orion Nebula a new shape on every page load.
A **seeded** random number generator gives the same sequence for the same
seed. `frontend/src/nebulaCloud.ts` uses "mulberry32":

```ts
export function seededRandom(seed: string): () => number {
  let h = 1779033703;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 3432918353) >>> 0;
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // 0 <= result < 1
  };
}
```

You don't need to memorise the magic numbers. The ideas: the seed string is
mixed into one 32-bit number `h`; each call moves `h` along and scrambles it
with multiplies, shifts (`>>>`) and XORs (`^`); `>>> 0` keeps it a whole
unsigned 32-bit number; dividing by 2³² makes it 0..1. `Math.imul` is a 32-bit
multiply (a normal `*` would lose precision on numbers this big).

### 2. Clumps: the bell curve

Even random dots look like noise, not gas. Gas clumps. So we pick 6 clump
centres, and scatter each dot around one using a **bell curve** (normal
distribution): most dots close to the centre, a few further out.
The Box-Muller method turns two even random numbers into one bell-curve one:

```ts
function gaussian(rand: () => number): number {
  const u = 1 - rand(); // never 0, so the log below is safe
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}
```

The cloud is flattened (depth spread 0.12 vs width 0.3), because a photo
usually shows a nebula's broad side, and every dot is kept inside a ball of
radius size/2.

### 3. Which pixel is behind this dot?

The photo spans -size/2..size/2. Pixel rows count down from the top, but y
counts up. So:

```ts
export function pixelUnder(x, y, size, width, height): [number, number] {
  const u = Math.min(Math.max(x / size + 0.5, 0), 1);
  const v = Math.min(Math.max(0.5 - y / size, 0), 1);
  return [Math.min(Math.floor(u * width), width - 1), Math.min(Math.floor(v * height), height - 1)];
}
```

The last `Math.min` matters: at exactly the right edge, `u = 1`, and
`floor(1 × 64) = 64`, which is one past the last pixel.

## Build it: putting it in the scene

`frontend/src/objects.ts`. The cloud is a `THREE.Points` added as a **child**
of the photo's mesh, so it turns with the photo. Until the photo arrives, the
dots get the placeholder colour; then `colourCloudFromPhoto` draws the photo
small (64×64) on a canvas, reads the pixels with `getImageData`, and colours
each dot:

```ts
const [px, py] = pixelUnder(pos.getX(i), pos.getY(i), size, w, h);
const k = (py * w + px) * 4; // 4 bytes per pixel: R, G, B, A
c.setRGB(pixels[k] / 255, pixels[k + 1] / 255, pixels[k + 2] / 255, THREE.SRGBColorSpace);
```

Both the photo and the dots use `AdditiveBlending`: colours add up, so black
adds nothing (the photo's black background disappears) and overlapping dots
glow brighter, like real gas.

## The idea: lensing into an off-screen picture (PR 8)

The hologram draws four views into four **render targets** (off-screen
pictures), then puts them on the screen in a cross. The lensing pass
(`lensing.ts`) also renders to its own target, then bends it with a shader.
PR 8 let it accept two new things:

- `fixedSize`: the size of the hologram's views, instead of the screen size.
- `output`: where to draw the bent result. `null` means the screen; a
  render target means one of the hologram's views.

In `hologram/hologram.ts`, each view tries lensing first:

```ts
this.viewCamera.lookAt(focus);
this.viewCamera.updateMatrixWorld();
if (this.lensing.render(scene, this.viewCamera, lenses, this.targets[i])) continue;
renderer.setRenderTarget(this.targets[i]);
renderer.render(scene, this.viewCamera);
```

The bug that took longest: without `updateMatrixWorld()`, nothing happened.
three.js only recalculates a camera's matrices when it *draws* with it. The
lensing pass projects the black hole's position with the camera *before*
drawing, so it used the previous view's camera, decided the black hole was
off-screen, and skipped lensing. Lesson: if you use a camera to project a
point yourself, update its matrices first.

## Challenges

```powershell
cd frontend
npm run challenge lesson5
```

1. **`seededRandom(seed)`**. You don't have to copy mulberry32. Any
   generator passes if it's repeatable, gives different numbers for
   different seeds, stays in 0..1, and averages about 0.5.
   - Simple option: a "linear congruential generator":
     `state = (Math.imul(state, 1664525) + 1013904223) >>> 0`, then `state / 4294967296`.
   - Hint: turn the seed string into a starting number by mixing in each
     `charCodeAt`.
2. **`gaussian(rand)`**. Box-Muller. The test checks mean 0, spread 1, and
   that `rand()` returning 0 doesn't give Infinity.
3. **`pixelUnder(x, y, size, width, height)`**.

## Check yourself

- Why would `Math.random()` be a problem for the hologram tour?
- Why do the dots use additive blending and `depthWrite: false`?
- What does `(py * w + px) * 4` point at, and why `* 4`?
- What breaks if you forget `updateMatrixWorld()`, and why does the normal view not need it?
