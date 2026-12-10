// The time machine: where the stars will be (or were) thousands of years from now.
//
// Every star drifts through space. The catalog knows how fast, from two
// measurements: how quickly it crawls across the sky (proper motion) and how
// fast it comes toward us or goes away (radial velocity, from the Doppler
// shift of its light). Together they give a velocity in 3D, and then
//
//   position at time t = position today + velocity * t
//
// That straight line is a good guess for a few hundred thousand years. Over
// millions of years the stars curve around the centre of the galaxy instead.

import type { ConstellationColumns, StarColumns } from "./api";
import { equatorialToScene } from "./astro";

/** The slider's ends, in thousands of years. */
export const MAX_KYR = 100;

/**
 * Star velocities in scene coordinates (ly per 1000 years), 3 numbers per
 * star, lined up with a StarTable (so row 0 is the Sun, which stays put:
 * the catalog measures every velocity from the Sun).
 */
export function starVelocities(cols: StarColumns): Float32Array {
  const out = new Float32Array((cols.count + 1) * 3);
  if (!cols.vx || !cols.vy || !cols.vz) return out; // an old demo snapshot: nothing moves
  for (let i = 0; i < cols.count; i++) {
    out.set(equatorialToScene(cols.vx[i], cols.vy[i], cols.vz[i]), (i + 1) * 3);
  }
  return out;
}

/** Velocities of both ends of every constellation line, 6 numbers per line like segmentPositions. */
export function segmentVelocities(cols: ConstellationColumns): Float32Array {
  const out = new Float32Array(cols.count * 6);
  const { vx1, vy1, vz1, vx2, vy2, vz2 } = cols;
  if (!vx1 || !vy1 || !vz1 || !vx2 || !vy2 || !vz2) return out;
  for (let i = 0; i < cols.count; i++) {
    out.set(equatorialToScene(vx1[i], vy1[i], vz1[i]), i * 6);
    out.set(equatorialToScene(vx2[i], vy2[i], vz2[i]), i * 6 + 3);
  }
  return out;
}

/**
 * Move every point in a straight line: out = start + velocity * kyr.
 * `out` can be a different array or the same one as `start`'s copy; returning
 * it makes the function easy to test.
 */
export function moveAlong(start: Float32Array, velocity: Float32Array, kyr: number, out: Float32Array): Float32Array {
  for (let i = 0; i < start.length; i++) out[i] = start[i] + velocity[i] * kyr;
  return out;
}

/** "Today", "12,000 years from now" or "40,000 years ago", for the panel. */
export function describeKyr(kyr: number): string {
  if (kyr === 0) return "Today";
  const years = Math.round(Math.abs(kyr) * 1000).toLocaleString("en-US");
  return kyr > 0 ? `${years} years from now` : `${years} years ago`;
}
