// Step 2 challenges. Replace each `throw` with your code.
// Run the tests with:  npm run challenge step2

export type Vec3 = [number, number, number];

/** 1. How bright a star really is, from how bright it looks and its distance. */
export function absoluteMagnitude(apparentMag: number, distLy: number): number {
  throw new Error("TODO: challenge 1");
}

/** 2a. Slide from a to b. t = 0 gives a, t = 1 gives b. */
export function lerp(a: number, b: number, t: number): number {
  throw new Error("TODO: challenge 2");
}

/** 2b. Slow, fast, slow. Takes and returns a number from 0 to 1. */
export function easeInOutCubic(t: number): number {
  throw new Error("TODO: challenge 2");
}

/** 3a. A vector at right angles to both a and b. */
export function cross(a: Vec3, b: Vec3): Vec3 {
  throw new Error("TODO: challenge 3");
}

/** 3b. The same direction as v, with length 1. */
export function normalize(v: Vec3): Vec3 {
  throw new Error("TODO: challenge 3");
}

/** 4. The direction you're looking, from yaw and pitch in radians. */
export function forwardFromAngles(yaw: number, pitch: number): Vec3 {
  throw new Error("TODO: challenge 4");
}

/** 5. Where a 3D point lands on screen, in pixels, or null if it's behind you. */
export function projectToScreen(point: Vec3, fovDeg: number, width: number, height: number): [number, number] | null {
  throw new Error("TODO: challenge 5");
}
