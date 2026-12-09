import { describe, expect, it } from "vitest";
import { segmentPositions } from "./constellations";

describe("segmentPositions", () => {
  it("puts both ends of each line in scene coordinates", () => {
    const pos = segmentPositions({
      count: 1, name: ["Ori"], a_id: [1], b_id: [2],
      x1: [1], y1: [2], z1: [3], x2: [4], y2: [5], z2: [6],
    });
    // equatorialToScene(x, y, z) = (x, z, -y)
    expect(Array.from(pos)).toEqual([1, 3, -2, 4, 6, -5]);
  });

  it("is empty when there are no lines", () => {
    expect(segmentPositions({ count: 0, name: [], a_id: [], b_id: [], x1: [], y1: [], z1: [], x2: [], y2: [], z2: [] }).length).toBe(0);
  });
});
