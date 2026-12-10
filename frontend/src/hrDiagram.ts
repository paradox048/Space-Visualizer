// The Hertzsprung-Russell diagram: every star placed by its colour and its
// true brightness instead of where it is in space.
//
// Around 1910, Ejnar Hertzsprung and Henry Norris Russell plotted stars this
// way and found they don't land just anywhere. Most sit on one diagonal band
// (the main sequence: stars burning hydrogen, like the Sun). Swollen old stars
// (giants and supergiants) sit above it, and small hot dead cores (white
// dwarfs) below it. Morphing the 3D map into this chart shows that the same
// stars you fly between are sorted by physics, not by place.

/** Colour index (B-V) at the left and right edges. Left is hot and blue, right cool and red. */
export const CI_RANGE: [number, number] = [-0.4, 2.0];
/** Absolute magnitude at the top and bottom. Smaller is brighter, so brighter is up. */
export const ABSMAG_RANGE: [number, number] = [-8, 17];
/** Size of the chart in scene units (light years), centred on the Sun's spot in space (0, 0, 0). */
export const WIDTH = 160;
export const HEIGHT = 120;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** Where a star goes on the chart, in scene coordinates (the chart stands upright in the x-y plane). */
export function hrPoint(ci: number, absmag: number): [number, number, number] {
  const u = (clamp(ci, ...CI_RANGE) - CI_RANGE[0]) / (CI_RANGE[1] - CI_RANGE[0]);
  const v = (clamp(absmag, ...ABSMAG_RANGE) - ABSMAG_RANGE[0]) / (ABSMAG_RANGE[1] - ABSMAG_RANGE[0]);
  return [(u - 0.5) * WIDTH, (0.5 - v) * HEIGHT, 0];
}

/** hrPoint for every star at once, 3 numbers per star like StarTable.positions. */
export function hrPositions(ci: ArrayLike<number>, absmag: ArrayLike<number>): Float32Array {
  const out = new Float32Array(absmag.length * 3);
  for (let i = 0; i < absmag.length; i++) out.set(hrPoint(ci[i], absmag[i]), i * 3);
  return out;
}

/** Start slow, speed up, slow down (the same curve as the camera's flights). */
export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** out = a + (b - a) * t, for every number. `out` may be `a`. */
export function blend(a: Float32Array, b: Float32Array, t: number, out: Float32Array): Float32Array {
  for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
}

/** Names written on the chart, at a typical colour and brightness for each group. */
export const REGIONS = [
  { label: "Main sequence", ci: 0.9, absmag: 9.5 },
  { label: "Giants", ci: 1.25, absmag: -1.2 },
  { label: "Supergiants", ci: 0.8, absmag: -7 },
  { label: "White dwarfs", ci: 0.1, absmag: 14 },
  { label: "Hot, blue ←", ci: -0.3, absmag: 17 },
  { label: "→ Cool, red", ci: 1.85, absmag: 17 },
  { label: "↑ Brighter", ci: -0.4, absmag: -7.5 },
];
