import { describe, expect, it } from "vitest";
import { absoluteMagnitude, cross, easeInOutCubic, forwardFromAngles, lerp, normalize, projectToScreen, type Vec3 } from "./challenges";

const close = (a: number[], b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 4));

describe("1. absoluteMagnitude", () => {
  it("is unchanged at 10 parsecs", () => expect(absoluteMagnitude(3, 32.6156)).toBeCloseTo(3, 4));
  it("works for Sirius (looks -1.46 from 8.6 ly, really 1.42)", () => expect(absoluteMagnitude(-1.46, 8.6)).toBeCloseTo(1.42, 1));
  it("works for the Sun (looks -26.74 from 1.58e-5 ly, really 4.83)", () => expect(absoluteMagnitude(-26.74, 1.5813e-5)).toBeCloseTo(4.83, 1));
});

describe("2. lerp and easeInOutCubic", () => {
  it("lerp hits both ends and the middle", () => {
    expect(lerp(10, 20, 0)).toBe(10);
    expect(lerp(10, 20, 1)).toBe(20);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
  });
  it("easing starts at 0, ends at 1 and passes 0.5 in the middle", () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
  });
  it("easing starts slow and ends slow", () => {
    expect(easeInOutCubic(0.1)).toBeLessThan(0.1);
    expect(easeInOutCubic(0.9)).toBeGreaterThan(0.9);
  });
});

describe("3. cross and normalize", () => {
  it("x cross y is z", () => close(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1]));
  it("is at right angles to both inputs", () => {
    const a: Vec3 = [1, 2, 3], b: Vec3 = [-4, 0, 2];
    const c = cross(a, b);
    expect(c[0] * a[0] + c[1] * a[1] + c[2] * a[2]).toBeCloseTo(0);
    expect(c[0] * b[0] + c[1] * b[1] + c[2] * b[2]).toBeCloseTo(0);
  });
  it("normalize makes length 1 and keeps the direction", () => close(normalize([3, 0, 4]), [0.6, 0, 0.8]));
});

describe("4. forwardFromAngles", () => {
  it("looks down -z at yaw 0, pitch 0", () => close(forwardFromAngles(0, 0), [0, 0, -1]));
  it("turning left 90 degrees looks down -x", () => close(forwardFromAngles(Math.PI / 2, 0), [-1, 0, 0]));
  it("looking straight up gives +y", () => close(forwardFromAngles(0.3, Math.PI / 2), [0, 1, 0]));
  it("always has length 1", () => {
    const [x, y, z] = forwardFromAngles(1.1, -0.6);
    expect(Math.hypot(x, y, z)).toBeCloseTo(1);
  });
});

describe("5. projectToScreen", () => {
  it("puts a point straight ahead in the middle", () => close(projectToScreen([0, 0, -10], 60, 800, 600)!, [400, 300]));
  it("returns null for points behind the camera", () => expect(projectToScreen([0, 0, 5], 60, 800, 600)).toBeNull());
  it("puts a point on the top edge of the view at y = 0", () => {
    // tan(30 degrees) * 10 is the height of the top edge, 10 units away.
    close(projectToScreen([0, Math.tan(Math.PI / 6) * 10, -10], 60, 800, 600)!, [400, 0]);
  });
  it("accounts for a wide screen", () => {
    const edge = Math.tan(Math.PI / 6) * 10 * (800 / 600);
    close(projectToScreen([edge, 0, -10], 60, 800, 600)!, [800, 300]);
  });
  it("moves far things toward the centre", () => {
    const near = projectToScreen([1, 0, -2], 60, 800, 600)![0];
    const far = projectToScreen([1, 0, -20], 60, 800, 600)![0];
    expect(near - 400).toBeGreaterThan(far - 400);
  });
});
