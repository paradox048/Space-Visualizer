import { describe, expect, it } from "vitest";
import * as real from "../../src/hologram/layout";
import { hologramLayout, pyramidFace, rotateAroundY } from "./challenges";

describe("1. rotateAroundY", () => {
  it("a quarter turn takes +z to +x", () => {
    const [x, y, z] = rotateAroundY(0, 0, 1, Math.PI / 2);
    expect(x).toBeCloseTo(1);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(0);
  });
  it("never changes y", () => expect(rotateAroundY(3, 7, -2, 1.234)[1]).toBe(7));
  it("keeps the same distance from the axis", () => {
    const [x, , z] = rotateAroundY(3, 0, 4, 0.8);
    expect(Math.hypot(x, z)).toBeCloseTo(5);
  });
  it("four quarter turns get you back where you started", () => {
    let v: [number, number, number] = [1, 2, 3];
    for (let i = 0; i < 4; i++) v = rotateAroundY(...v, Math.PI / 2);
    v.forEach((n, i) => expect(n).toBeCloseTo([1, 2, 3][i]));
  });
});

describe("2. hologramLayout", () => {
  for (const [w, h] of [[900, 600], [1080, 1920], [500, 500]]) {
    it(`matches the real layout on a ${w} x ${h} screen`, () => {
      expect(hologramLayout(w, h)).toEqual(real.hologramLayout(w, h));
    });
  }
});

describe("3. pyramidFace", () => {
  it("matches the classic 6 cm phone pyramid", () => {
    const f = pyramidFace(6, 1);
    expect(f.slantHeight).toBeCloseTo(3.54, 2);
    expect(f.standingHeight).toBeCloseTo(2.5);
    expect(f.sideEdge).toBeCloseTo(4.33, 2);
    expect(f.baseAngleDeg).toBeCloseTo(54.74, 1);
  });
  it("matches the real code for a monitor-sized pyramid", () => {
    const mine = pyramidFace(24, 4);
    const theirs = real.pyramidFace(24, 4);
    for (const key of Object.keys(theirs) as (keyof typeof theirs)[]) expect(mine[key]).toBeCloseTo(theirs[key]);
  });
});
