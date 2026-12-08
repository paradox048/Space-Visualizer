import { describe, expect, it } from "vitest";
import { apparentMagnitude, equatorialToScene, fluxRatio, SUN_ABSMAG } from "./astro";

describe("apparentMagnitude", () => {
  it("equals the absolute magnitude at 10 parsecs", () => {
    expect(apparentMagnitude(1.42, 32.6156)).toBeCloseTo(1.42, 5);
  });

  it("gives Sirius its familiar brightness from Earth", () => {
    // Sirius: absolute magnitude 1.42, 8.6 light years away, appears at about -1.46.
    expect(apparentMagnitude(1.42, 8.6)).toBeCloseTo(-1.46, 1);
  });

  it("makes the Sun a dim star from Alpha Centauri", () => {
    // From 4.37 ly the Sun would look about as bright as Capella (~0.5).
    expect(apparentMagnitude(SUN_ABSMAG, 4.37)).toBeCloseTo(0.46, 1);
  });
});

describe("fluxRatio", () => {
  it("is 100 for 5 magnitudes brighter", () => {
    expect(fluxRatio(1, 6)).toBeCloseTo(100, 6);
  });
});

describe("equatorialToScene", () => {
  it("puts the north celestial pole straight up", () => {
    expect(equatorialToScene(0, 0, 5)).toEqual([0, 5, -0]);
  });
});
