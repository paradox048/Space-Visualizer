// Step 4 challenges. Replace each `throw` with your code.
// Run the tests with:  npm run challenge step4

/** 1. Turn (x, y, z) around the vertical axis by `angle` radians. */
export function rotateAroundY(x: number, y: number, z: number, angle: number): [number, number, number] {
  throw new Error("TODO: challenge 1");
}

export interface ViewRect {
  name: "front" | "right" | "back" | "left";
  cx: number;
  cy: number;
  size: number;
  rotationDeg: number;
}

/** 2. Where the four views go on a width x height screen (y = 0 is the top). */
export function hologramLayout(width: number, height: number): ViewRect[] {
  throw new Error("TODO: challenge 2");
}

export interface PyramidFace {
  slantHeight: number;
  sideEdge: number;
  baseAngleDeg: number;
  standingHeight: number;
}

/** 3. The shape of one face of a 45-degree pyramid. */
export function pyramidFace(bottom: number, top: number): PyramidFace {
  throw new Error("TODO: challenge 3");
}
