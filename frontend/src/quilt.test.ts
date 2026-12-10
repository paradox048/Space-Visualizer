import { describe, expect, it } from "vitest";
import { quiltFileName, quiltView, QUILT_PRESETS, tileOrigin } from "./quilt";

const portrait = QUILT_PRESETS[0];

describe("quiltView", () => {
  it("fans the cameras out evenly, left to right", () => {
    const first = quiltView(0, 48, 10, 40, 0.75);
    const middle = quiltView(23.5, 48, 10, 40, 0.75);
    const last = quiltView(47, 48, 10, 40, 0.75);
    expect(first.offset).toBeCloseTo(-10 * Math.tan((20 * Math.PI) / 180));
    expect(middle.offset).toBeCloseTo(0);
    expect(last.offset).toBeCloseTo(-first.offset);
  });

  it("shears each picture so the focus point stays in the centre", () => {
    // A camera slid right by `offset` sees the focus point at x = -offset
    // (camera space), focusDist in front. Project it with the sheared matrix.
    const focusDist = 10, fov = 40, aspect = 0.75;
    const { offset, shear } = quiltView(47, 48, focusDist, fov, aspect);
    const p00 = 1 / (aspect * Math.tan((fov * Math.PI) / 360));
    const clipX = p00 * -offset + shear * -focusDist;
    expect(clipX / focusDist).toBeCloseTo(0);
  });
});

describe("tileOrigin", () => {
  it("starts bottom-left and goes across, then up", () => {
    expect(tileOrigin(0, portrait)).toEqual({ x: 0, y: 0, w: 420, h: 560 });
    expect(tileOrigin(7, portrait)).toMatchObject({ x: 2940, y: 0 });
    expect(tileOrigin(8, portrait)).toMatchObject({ x: 0, y: 560 });
    expect(tileOrigin(47, portrait)).toMatchObject({ x: 2940, y: 2800 });
  });
});

describe("quiltFileName", () => {
  it("tells Looking Glass Studio the layout", () => {
    expect(quiltFileName("Orion Nebula", portrait)).toBe("Orion-Nebula_qs8x6a0.75.png");
    expect(quiltFileName("", QUILT_PRESETS[1])).toBe("space_qs11x6a0.5625.png");
  });
});
