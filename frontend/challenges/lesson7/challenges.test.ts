import { describe, expect, it } from "vitest";
import * as cam from "../../src/flyCamera";
import * as real from "../../src/tour";
import { hashForPlace, placeFromHash, tourStops, twoFingerChange } from "./challenges";

describe("1. twoFingerChange", () => {
  it("measures a pinch", () => {
    const g = twoFingerChange({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: -50, y: 0 }, { x: 150, y: 0 });
    expect(g.scale).toBeCloseTo(2);
    expect(g.dx).toBeCloseTo(0);
    expect(g.dy).toBeCloseTo(0);
  });
  it("measures a two-finger slide", () => {
    const g = twoFingerChange({ x: 0, y: 0 }, { x: 30, y: 40 }, { x: 10, y: -5 }, { x: 40, y: 35 });
    expect(g.scale).toBeCloseTo(1);
    expect(g.dx).toBeCloseTo(10);
    expect(g.dy).toBeCloseTo(-5);
  });
  it("doesn't divide by zero when both fingers start on the same spot", () => {
    const p = { x: 5, y: 5 };
    expect(twoFingerChange(p, p, { x: 0, y: 0 }, { x: 9, y: 9 }).scale).toBe(1);
  });
  it("matches the real code", () => {
    const pts = [{ x: 3, y: 4 }, { x: 80, y: 21 }, { x: 0, y: 7 }, { x: 95, y: 60 }];
    expect(twoFingerChange(pts[0], pts[1], pts[2], pts[3])).toEqual(cam.twoFingerChange(pts[0], pts[1], pts[2], pts[3]));
  });
});

describe("2. deep links", () => {
  it("reads the place from the address bar", () => {
    expect(placeFromHash("#Orion%20Nebula")).toBe("Orion Nebula");
    expect(placeFromHash("#Sgr%20A*")).toBe("Sgr A*");
    expect(placeFromHash("#")).toBeNull();
    expect(placeFromHash("")).toBeNull();
  });
  it("writes a link that reads back the same", () => {
    for (const name of ["Orion Nebula", "Gaia BH1", "M1 / Crab #1"]) expect(placeFromHash(hashForPlace(name))).toBe(name);
    expect(hashForPlace("Orion Nebula")).toBe("#Orion%20Nebula");
  });
});

describe("3. tourStops", () => {
  const objects = [
    { name: "Orion", kind: "nebula" }, { name: "Crab", kind: "nebula" }, { name: "Lagoon", kind: "nebula" },
    { name: "Sgr A*", kind: "black_hole" },
  ];
  it("takes turns between the groups", () => {
    expect(tourStops(objects, ["Ran", "Pollux"])).toEqual(["Orion", "Sgr A*", "Ran", "Crab", "Pollux", "Lagoon"]);
  });
  it("works with empty groups", () => {
    expect(tourStops([], ["Ran"])).toEqual(["Ran"]);
    expect(tourStops([], [])).toEqual([]);
  });
  it("matches the real code", () => {
    expect(tourStops(objects, ["Ran", "Fomalhaut"])).toEqual(real.tourStops(objects, new Set(["Ran", "Fomalhaut"])));
  });
});
