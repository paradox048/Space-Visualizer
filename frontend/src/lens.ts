// The maths of gravitational lensing, kept apart from three.js so it can be
// tested. lensing.ts does the same thing on the GPU for every pixel.
//
// A black hole bends light passing near it. For a single point mass, a light
// ray that reaches your eye at angle θ from the black hole actually started
// at angle β in the sky behind it, where
//
//   β = θ − θE² / θ          (the "lens equation")
//
// θE is the Einstein radius. A star exactly behind the black hole (β = 0)
// shows up as a ring of radius θE: an Einstein ring.

/**
 * Real event horizons are tiny: Gaia BH1's is 29 km across, about three
 * trillionths of a light year. To see anything at light-year scale we blow
 * them up enormously. Cube root of the mass keeps big and small ones on screen.
 */
export function visualHorizonLy(massMsun: number): number {
  return 0.02 * Math.cbrt(massMsun);
}

/** The dark "shadow" a black hole casts is about 2.6 times its horizon. */
export const SHADOW_PER_HORIZON = 2.6;
/** We draw the Einstein ring a bit outside the shadow, so it's easy to see. */
export const EINSTEIN_PER_SHADOW = 1.5;

/**
 * For a pixel at offset (dx, dy) from the black hole's centre, where in the
 * unlensed picture should we take its colour from? Returns that offset.
 */
export function lensSourceOffset(dx: number, dy: number, einsteinRadius: number): [number, number] {
  const r2 = dx * dx + dy * dy;
  if (r2 === 0) return [0, 0];
  const k = 1 - (einsteinRadius * einsteinRadius) / r2;
  return [dx * k, dy * k];
}

/** How big something of `radius` looks on screen, in pixels, from `distance` away. */
export function radiusInPixels(radius: number, distance: number, fovDeg: number, screenHeight: number): number {
  if (distance <= radius) return Infinity;
  const halfFov = (fovDeg * Math.PI) / 360;
  return (radius / Math.sqrt(distance * distance - radius * radius) / Math.tan(halfFov)) * (screenHeight / 2);
}
