// Step 3 challenges. Replace each `throw` with your code.
// Run the tests with:  npm run challenge step3

/** 1. Lens equation: which un-bent offset should this pixel copy from? */
export function lensSourceOffset(dx: number, dy: number, einsteinRadius: number): [number, number] {
  throw new Error("TODO: challenge 1");
}

/** 2. How much brighter an image at angle `theta` looks. */
export function magnification(theta: number, einsteinRadius: number): number {
  throw new Error("TODO: challenge 2");
}

/** 3. The real size of an Einstein ring, in milliarcseconds. */
export function realEinsteinRadiusMas(massMsun: number, lensDistLy: number, sourceDistLy: number): number {
  throw new Error("TODO: challenge 3");
}
