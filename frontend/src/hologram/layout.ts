// Pure maths for the Pepper's ghost hologram: where the four views go on
// screen, and the shape of the plastic pyramid. No three.js here.

/** One of the four views, in screen pixels (0,0 is the top-left corner). */
export interface ViewRect {
  name: "front" | "right" | "back" | "left";
  /** Centre of the square, in pixels. */
  cx: number;
  cy: number;
  /** Width and height of the square, in pixels. */
  size: number;
  /**
   * Which way the top of the picture points, in degrees counter-clockwise
   * from "up the screen". The top of every picture points away from the
   * centre, so each one reflects the right way up in its face of the pyramid.
   */
  rotationDeg: number;
}

/**
 * Four squares around an empty centre square, like a plus sign:
 *
 *          [ front ]
 *   [ left ][ empty ][ right ]
 *          [ back  ]
 *
 * The whole plus fits in the smaller of width and height, so each square is a
 * third of that.
 */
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

/**
 * Turn the vector (x, y, z) around the vertical y axis by `angle` radians,
 * counter-clockwise when you look down from above.
 */
export function rotateAroundY(x: number, y: number, z: number, angle: number): [number, number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c + z * s, y, -x * s + z * c];
}

/** The shape of one face of the pyramid, which is a trapezoid. */
export interface PyramidFace {
  /** Distance from the short edge to the long edge, measured on the plastic. */
  slantHeight: number;
  /** Length of each slanted side edge. */
  sideEdge: number;
  /** Angle between the long edge and a side edge, in degrees. */
  baseAngleDeg: number;
  /** How tall the finished pyramid stands. */
  standingHeight: number;
}

/**
 * Pepper's ghost only works if each face leans at 45 degrees to the screen,
 * so the reflection comes straight out at you. That fixes everything once you
 * pick the long edge (`bottom`) and the short edge (`top`).
 */
export function pyramidFace(bottom: number, top: number): PyramidFace {
  const inset = (bottom - top) / 2; // how far each side steps in
  const standingHeight = inset; // 45 degrees: rises as much as it steps in
  const slantHeight = Math.hypot(inset, standingHeight); // = inset * sqrt(2)
  const sideEdge = Math.hypot(slantHeight, inset);
  const baseAngleDeg = (Math.atan2(slantHeight, inset) * 180) / Math.PI;
  return { slantHeight, sideEdge, baseAngleDeg, standingHeight };
}

/**
 * A printable cutting template: four trapezoids side by side, alternating up
 * and down so they share their slanted edges. Sizes are in centimetres and
 * the SVG uses real millimetres, so print it at 100% ("actual size").
 */
export function pyramidTemplateSvg(bottomCm: number, topCm: number): string {
  const f = pyramidFace(bottomCm, topCm);
  const mm = (cm: number) => +(cm * 10).toFixed(2);
  const inset = (bottomCm - topCm) / 2;
  const h = f.slantHeight;
  const margin = 1;
  const shapes: string[] = [];
  for (let i = 0; i < 4; i++) {
    // Each trapezoid starts where the last one's slanted edge was.
    const x0 = margin + i * (bottomCm - inset);
    const up = i % 2 === 0;
    const yTop = margin;
    const yBottom = margin + h;
    const pts = up
      ? [[x0, yBottom], [x0 + bottomCm, yBottom], [x0 + bottomCm - inset, yTop], [x0 + inset, yTop]]
      : [[x0, yTop], [x0 + bottomCm, yTop], [x0 + bottomCm - inset, yBottom], [x0 + inset, yBottom]];
    shapes.push(`<polygon points="${pts.map(([x, y]) => `${mm(x)},${mm(y)}`).join(" ")}" />`);
  }
  const width = margin * 2 + bottomCm + 3 * (bottomCm - inset);
  const height = margin * 2 + h + 1.2;
  const note = `Long edge ${bottomCm} cm, short edge ${topCm} cm, face height ${h.toFixed(2)} cm. Print at 100%.`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${mm(width)}mm" height="${mm(height)}mm" viewBox="0 0 ${mm(width)} ${mm(height)}">`,
    `<g fill="none" stroke="black" stroke-width="0.3">${shapes.join("")}</g>`,
    `<text x="${mm(margin)}" y="${mm(margin + h + 0.8)}" font-family="sans-serif" font-size="4">${note}</text>`,
    `</svg>`,
  ].join("\n");
}
