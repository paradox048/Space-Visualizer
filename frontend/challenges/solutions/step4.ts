// SPOILERS: answers to the step 4 challenges. Try them yourself first!
// (They're the same as src/hologram/layout.ts, written out step by step.)

export function rotateAroundY(x: number, y: number, z: number, angle: number): [number, number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c + z * s, y, -x * s + z * c];
}

export interface ViewRect {
  name: "front" | "right" | "back" | "left";
  cx: number;
  cy: number;
  size: number;
  rotationDeg: number;
}

export function hologramLayout(width: number, height: number): ViewRect[] {
  const size = Math.min(width, height) / 3;
  const cx = width / 2;
  const cy = height / 2;
  return [
    { name: "front", cx, cy: cy - size, size, rotationDeg: 0 },
    { name: "left", cx: cx - size, cy, size, rotationDeg: 90 },
    { name: "back", cx, cy: cy + size, size, rotationDeg: 180 },
    { name: "right", cx: cx + size, cy, size, rotationDeg: 270 },
  ];
}

export interface PyramidFace {
  slantHeight: number;
  sideEdge: number;
  baseAngleDeg: number;
  standingHeight: number;
}

export function pyramidFace(bottom: number, top: number): PyramidFace {
  const inset = (bottom - top) / 2;
  const standingHeight = inset;
  const slantHeight = Math.hypot(inset, standingHeight);
  const sideEdge = Math.hypot(slantHeight, inset);
  const baseAngleDeg = (Math.atan2(slantHeight, inset) * 180) / Math.PI;
  return { slantHeight, sideEdge, baseAngleDeg, standingHeight };
}
