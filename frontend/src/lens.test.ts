import { describe, expect, it } from "vitest";
import { lensSourceOffset, radiusInPixels, visualHorizonLy } from "./lens";

describe("lensSourceOffset", () => {
  it("leaves far-away pixels almost alone", () => {
    const [x, y] = lensSourceOffset(1000, 0, 10);
    expect(x).toBeCloseTo(999.9);
    expect(y).toBe(0);
  });

  it("maps the Einstein ring to the point straight behind the black hole", () => {
    const [x, y] = lensSourceOffset(6, 8, 10);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
  });

  it("flips pixels inside the ring to the other side", () => {
    expect(lensSourceOffset(5, 0, 10)[0]).toBeLessThan(0);
  });
});

describe("radiusInPixels", () => {
  it("fills half the screen height when the edge is at half the field of view", () => {
    // Radius 1 seen from sqrt(1 + 1/tan(30°)^2) away has its edge at 30 degrees.
    const d = Math.sqrt(1 + 3);
    expect(radiusInPixels(1, d, 60, 800)).toBeCloseTo(400);
  });
});

describe("visualHorizonLy", () => {
  it("makes heavier black holes bigger", () => {
    expect(visualHorizonLy(4e6)).toBeGreaterThan(visualHorizonLy(10));
  });
});
