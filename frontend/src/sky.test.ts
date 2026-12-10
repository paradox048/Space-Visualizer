import { describe, expect, it } from "vitest";
import { equatorialToScene } from "./astro";
import { skyUv } from "./sky";

/** Scene direction for a sky position, using the same axes as the stars. */
function dir(raDeg: number, decDeg: number) {
  const ra = (raDeg * Math.PI) / 180;
  const dec = (decDeg * Math.PI) / 180;
  return equatorialToScene(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec));
}

describe("skyUv", () => {
  it("puts RA 0, Dec 0 at the left edge, halfway up", () => {
    const [u, v] = skyUv(...dir(0, 0));
    expect(u).toBeCloseTo(0);
    expect(v).toBeCloseTo(0.5);
  });

  it("matches the backend's map for any position", () => {
    for (const [ra, dec] of [[90, 30], [270, -60], [180, 0], [45.5, 80]]) {
      const [u, v] = skyUv(...dir(ra, dec));
      expect(u * 360).toBeCloseTo(ra, 6);
      expect((v - 0.5) * 180).toBeCloseTo(dec, 6);
    }
  });

  it("puts the north celestial pole (straight up) at the top", () => {
    expect(skyUv(0, 1, 0)[1]).toBeCloseTo(1);
  });

  it("doesn't care how long the direction vector is", () => {
    expect(skyUv(...(dir(123, -45).map((n) => n * 5000) as [number, number, number]))).toEqual(
      skyUv(...dir(123, -45)).map((n) => expect.closeTo(n, 9)),
    );
  });
});
