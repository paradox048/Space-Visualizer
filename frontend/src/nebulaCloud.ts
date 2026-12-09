// The maths behind the 3D nebula clouds in objects.ts.
//
// A photo of a nebula is flat: it tells us what the nebula looks like from
// Earth, but nothing about how deep it is. So, like the "layering" approach
// that planetariums use, we make up a believable depth: a few hundred glowing
// dots spread out in clumps in front of and behind the photo. Each dot takes
// the colour of the photo at the spot it sits over, so from Earth the cloud
// lines up with the picture, and from the side it still looks like gas.
// This is an artistic reconstruction, not measured 3D data.

/**
 * A random number generator that always gives the same numbers for the same
 * seed ("mulberry32"). Math.random() would give every nebula a new shape on
 * every page load; this way the Orion Nebula always looks the same.
 */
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

/** A bell-curve random number (mean 0, spread 1), by the Box-Muller method. */
function gaussian(rand: () => number): number {
  const u = 1 - rand(); // never 0, so the log below is safe
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

export interface Cloud {
  /** x, y, z for each dot, in the photo's own space: the photo spans -size/2..size/2 in x and y. */
  positions: Float32Array;
  /** How bright each dot is, 0..1. */
  brightness: Float32Array;
}

/**
 * Scatter `count` dots in a few clumps inside a flattened ball `size` across.
 * The cloud is a third as deep as it is wide, since most nebula photos show
 * the broad side. No dot is further than size/2 from the centre.
 */
export function nebulaCloud(seed: string, count: number, size: number): Cloud {
  const rand = seededRandom(seed);
  const r = size / 2;
  const clumps = Array.from({ length: 6 }, () => [
    (rand() - 0.5) * r, (rand() - 0.5) * r, (rand() - 0.5) * r * 0.3,
  ]);
  const positions = new Float32Array(count * 3);
  const brightness = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const c = clumps[i % clumps.length];
    let x = 0, y = 0, z = 0;
    // Try a few times to land inside the ball; fall back to the clump centre.
    for (let tries = 0; tries < 8; tries++) {
      x = c[0] + gaussian(rand) * r * 0.3;
      y = c[1] + gaussian(rand) * r * 0.3;
      z = c[2] + gaussian(rand) * r * 0.12;
      if (x * x + y * y + z * z <= r * r) break;
      [x, y, z] = c;
    }
    positions.set([x, y, z], i * 3);
    brightness[i] = 0.35 + 0.65 * rand();
  }
  return { positions, brightness };
}

/**
 * Which pixel of a `width` x `height` picture sits behind the point (x, y) of
 * a photo plane `size` across? Row 0 is the top of the picture, which is +y.
 */
export function pixelUnder(x: number, y: number, size: number, width: number, height: number): [number, number] {
  const u = Math.min(Math.max(x / size + 0.5, 0), 1);
  const v = Math.min(Math.max(0.5 - y / size, 0), 1);
  return [Math.min(Math.floor(u * width), width - 1), Math.min(Math.floor(v * height), height - 1)];
}
