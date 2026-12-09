// Lesson 7 challenges. Replace each `throw` with your code.
// Run the tests with:  npm run challenge lesson7

export interface Point2 { x: number; y: number }

/**
 * 1. Two fingers moved from (a0, b0) to (a1, b1). How much did they spread
 * apart (scale: 1 = no change, 2 = twice as far apart), and how far did the
 * point between them move (dx, dy)?
 */
export function twoFingerChange(a0: Point2, b0: Point2, a1: Point2, b1: Point2): { scale: number; dx: number; dy: number } {
  throw new Error("TODO: challenge 1");
}

/** 2a. "#Orion%20Nebula" -> "Orion Nebula". "" or "#" -> null. */
export function placeFromHash(hash: string): string | null {
  throw new Error("TODO: challenge 2a");
}

/** 2b. The other way round: "Orion Nebula" -> "#Orion%20Nebula". */
export function hashForPlace(name: string): string {
  throw new Error("TODO: challenge 2b");
}

export interface TourObject { name: string; kind: string }

/** 3. The tour's stops: one nebula, one black hole, one star, and again, until all are used. */
export function tourStops(objects: TourObject[], stars: string[]): string[] {
  throw new Error("TODO: challenge 3");
}
