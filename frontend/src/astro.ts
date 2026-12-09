// Small, pure astronomy helpers. No three.js in here, so they are easy to test
// (see astro.test.ts) and easy to read.

export const LY_PER_PARSEC = 3.26156;

/** The Sun's absolute magnitude: how bright it would look from 10 parsecs. */
export const SUN_ABSMAG = 4.83;

/**
 * The backend uses the equatorial frame, where +z points at the north
 * celestial pole. three.js treats +y as "up", so we swap axes:
 *
 *   scene x =  x
 *   scene y =  z   (north pole is up on screen)
 *   scene z = -y   (keeps the axes right-handed)
 */
export function equatorialToScene(x: number, y: number, z: number): [number, number, number] {
  return [x, z, -y];
}

/**
 * Apparent magnitude of a star with absolute magnitude `absmag` seen from
 * `distLy` light years away (the "distance modulus"):
 *
 *   m = M + 5 * log10(d / 10 pc)
 *
 * Remember that magnitudes run backwards: smaller numbers are brighter.
 */
export function apparentMagnitude(absmag: number, distLy: number): number {
  const distPc = Math.max(distLy, 1e-6) / LY_PER_PARSEC;
  return absmag + 5 * Math.log10(distPc / 10);
}

/**
 * How bright a star looks relative to a "limit" magnitude, as a flux ratio.
 * 1 means exactly at the limit, 100 means 5 magnitudes brighter.
 * The vertex shader in starField.ts does the same maths on the GPU.
 */
export function fluxRatio(apparentMag: number, limitMag: number): number {
  return Math.pow(10, -0.4 * (apparentMag - limitMag));
}
