import { describe, expect, it } from "vitest";
import { equatorialToScene } from "../../src/astro";
import * as real from "../../src/sky";
import { sceneToEquatorial, skyUv } from "./challenges";

describe("1. sceneToEquatorial", () => {
  it("undoes equatorialToScene", () => {
    for (const v of [[1, 2, 3], [-4, 0.5, 7], [0, 0, -1]] as [number, number, number][]) {
      const back = sceneToEquatorial(...equatorialToScene(...v));
      back.forEach((n, i) => expect(n).toBeCloseTo(v[i]));
    }
  });
});

describe("2. skyUv", () => {
  it("puts straight up (the north celestial pole) at the top", () => expect(skyUv(0, 1, 0)[1]).toBeCloseTo(1));
  it("puts RA 0, Dec 0 at the left edge", () => {
    const [u, v] = skyUv(...equatorialToScene(1, 0, 0));
    expect(u).toBeCloseTo(0);
    expect(v).toBeCloseTo(0.5);
  });
  it("never gives a negative u", () => expect(skyUv(...equatorialToScene(1, -0.01, 0))[0]).toBeGreaterThan(0.99));
  it("matches the real code in every direction", () => {
    for (let i = 0; i < 50; i++) {
      const d: [number, number, number] = [Math.sin(i * 1.7) * 3, Math.cos(i * 0.9), Math.sin(i * 0.4 + 1) * 2];
      const mine = skyUv(...d);
      const theirs = real.skyUv(...d);
      expect(mine[0]).toBeCloseTo(theirs[0], 9);
      expect(mine[1]).toBeCloseTo(theirs[1], 9);
    }
  });
});
