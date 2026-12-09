import { describe, expect, it } from "vitest";
import { hologramLayout, pyramidFace, pyramidTemplateSvg, rotateAroundY } from "./layout";

describe("hologramLayout", () => {
  it("puts four squares around the centre of a 900 x 600 screen", () => {
    const views = hologramLayout(900, 600);
    expect(views.map((v) => [v.name, v.cx, v.cy, v.size])).toEqual([
      ["front", 450, 100, 200],
      ["left", 250, 300, 200],
      ["back", 450, 500, 200],
      ["right", 650, 300, 200],
    ]);
  });
});

describe("rotateAroundY", () => {
  it("turns +z into +x after a quarter turn", () => {
    const [x, y, z] = rotateAroundY(0, 2, 1, Math.PI / 2);
    expect(x).toBeCloseTo(1);
    expect(y).toBe(2);
    expect(z).toBeCloseTo(0);
  });
});

describe("pyramidFace", () => {
  it("matches the classic phone pyramid (6 cm by 1 cm)", () => {
    const f = pyramidFace(6, 1);
    expect(f.slantHeight).toBeCloseTo(3.54, 2);
    expect(f.standingHeight).toBeCloseTo(2.5);
    expect(f.baseAngleDeg).toBeCloseTo(54.74, 1);
  });
});

describe("pyramidTemplateSvg", () => {
  it("draws four trapezoids in real millimetres", () => {
    const svg = pyramidTemplateSvg(6, 1);
    expect(svg.match(/<polygon/g)).toHaveLength(4);
    expect(svg).toContain('mm"');
  });
});
