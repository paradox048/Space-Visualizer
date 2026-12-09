import { describe, expect, it } from "vitest";
import { tourStops } from "./tour";

describe("tourStops", () => {
  const objects = [
    { name: "Orion Nebula", kind: "nebula" },
    { name: "Crab Nebula", kind: "nebula" },
    { name: "Ring Nebula", kind: "nebula" },
    { name: "Gaia BH1", kind: "black_hole" },
  ];

  it("takes a nebula, a black hole and a star in turn", () => {
    expect(tourStops(objects, new Set(["Ran", "Pollux", "Sirius"]))).toEqual([
      "Orion Nebula", "Gaia BH1", "Ran",
      "Crab Nebula", "Pollux",
      "Ring Nebula",
    ]);
  });

  it("skips stars that aren't loaded", () => {
    expect(tourStops(objects.slice(0, 1), new Set())).toEqual(["Orion Nebula"]);
  });

  it("is empty before anything has loaded", () => {
    expect(tourStops([], new Set())).toEqual([]);
  });
});
