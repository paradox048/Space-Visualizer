// Quilts for Looking Glass displays: real 3D you can see without glasses.
//
// A Looking Glass screen has a sheet of tiny lenses on top. Each lens sends
// different pixels in different directions, so each of your eyes (and each
// person in the room) sees the scene from a slightly different angle. To feed
// it, you draw the scene from many cameras in a row, left to right, and tile
// the pictures into one big image called a quilt. Looking Glass Studio opens a
// quilt and shows it as a hologram. The same quilts work for lenticular
// prints, the ridged 3D postcards.

/** A display's quilt layout, from Looking Glass's "recommended quilt settings". */
export interface QuiltPreset {
  id: string;
  label: string;
  columns: number;
  rows: number;
  width: number;
  height: number;
  /** The display's width / height. Each view is drawn with this shape, then squeezed into its tile. */
  aspect: number;
}

export const QUILT_PRESETS: QuiltPreset[] = [
  { id: "portrait", label: "Looking Glass Portrait", columns: 8, rows: 6, width: 3360, height: 3360, aspect: 0.75 },
  { id: "go", label: "Looking Glass Go", columns: 11, rows: 6, width: 4092, height: 4092, aspect: 0.5625 },
  { id: "16", label: 'Looking Glass 16" (landscape)', columns: 7, rows: 7, width: 5999, height: 5999, aspect: 16 / 9 },
];

/** How wide the fan of cameras is, end to end. Looking Glass's own tools use about 40 degrees. */
export const VIEW_CONE_DEG = 40;

/**
 * Camera `i` of `count`: how far to slide it sideways, and how much to shear
 * its picture so the object you're looking at stays put in every view.
 *
 * Sliding the camera right by `offset` moves the focus point left on screen.
 * The shear (a number added to the projection matrix) moves it back, so the
 * focus plane lines up in every view: that plane appears at the screen's
 * surface, nearer things float out of it and farther things sink behind.
 */
export function quiltView(
  i: number,
  count: number,
  focusDist: number,
  fovDeg: number,
  aspect: number,
  coneDeg = VIEW_CONE_DEG,
): { offset: number; shear: number } {
  const angle = ((count > 1 ? i / (count - 1) : 0.5) - 0.5) * coneDeg * (Math.PI / 180);
  const offset = focusDist * Math.tan(angle);
  // Half the width of the picture at the focus distance.
  const halfWidth = focusDist * Math.tan((fovDeg * Math.PI) / 360) * aspect;
  return { offset, shear: -offset / halfWidth };
}

/**
 * Where tile `i` goes, in pixels from the bottom-left corner (the way WebGL
 * counts). View 0, the leftmost camera, is the bottom-left tile; views go
 * across, then up.
 */
export function tileOrigin(i: number, preset: QuiltPreset): { x: number; y: number; w: number; h: number } {
  const w = Math.floor(preset.width / preset.columns);
  const h = Math.floor(preset.height / preset.rows);
  return { x: (i % preset.columns) * w, y: Math.floor(i / preset.columns) * h, w, h };
}

/** Looking Glass software reads the layout from the name: name_qs8x6a0.75.png */
export function quiltFileName(name: string, preset: QuiltPreset): string {
  const safe = name.replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "") || "space";
  const aspect = Number(preset.aspect.toFixed(4));
  return `${safe}_qs${preset.columns}x${preset.rows}a${aspect}.png`;
}
