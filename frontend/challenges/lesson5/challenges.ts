// Lesson 5 challenges. Replace each `throw` with your code.
// Run the tests with:  npm run challenge lesson5

/**
 * 1. A random number generator that gives the same numbers for the same seed.
 * Each call of the returned function gives a number from 0 (included) to 1 (not included).
 */
export function seededRandom(seed: string): () => number {
  throw new Error("TODO: challenge 1");
}

/** 2. A bell-curve random number (mean 0, spread 1) made from two even ones. */
export function gaussian(rand: () => number): number {
  throw new Error("TODO: challenge 2");
}

/**
 * 3. Which pixel of a width x height picture sits behind the point (x, y) of a
 * photo plane `size` across, centred on 0? Row 0 is the top of the picture (+y).
 */
export function pixelUnder(x: number, y: number, size: number, width: number, height: number): [number, number] {
  throw new Error("TODO: challenge 3");
}
