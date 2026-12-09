import { describe, expect, it } from "vitest";
import { lensSourceOffset, magnification, realEinsteinRadiusMas } from "./challenges";

describe("1. lensSourceOffset", () => {
  it("barely moves pixels far from the black hole", () => {
    const [x, y] = lensSourceOffset(0, 500, 5);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(499.95);
  });
  it("sends the Einstein ring to the spot right behind the black hole", () => {
    const [x, y] = lensSourceOffset(3, 4, 5);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
  });
  it("flips pixels inside the ring", () => {
    const [x] = lensSourceOffset(2, 0, 4);
    expect(x).toBeCloseTo(-6);
  });
  it("doesn't blow up at the exact centre", () => {
    const [x, y] = lensSourceOffset(0, 0, 4);
    expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
  });
});

describe("2. magnification", () => {
  it("is about 1 far away", () => expect(magnification(100, 1)).toBeCloseTo(1, 3));
  it("is 16/15 at twice the Einstein radius", () => expect(magnification(2, 1)).toBeCloseTo(16 / 15));
  it("is huge near the ring", () => expect(magnification(1.001, 1)).toBeGreaterThan(100));
  it("is never negative", () => expect(magnification(0.5, 1)).toBeGreaterThan(0));
});

describe("3. realEinsteinRadiusMas", () => {
  it("is about 9 milliarcseconds for Gaia BH1 lensing a star twice as far away", () => {
    expect(realEinsteinRadiusMas(9.78, 1560, 3120)).toBeCloseTo(9.1, 0);
  });
  it("matches the textbook value: 1 Sun, lens at 4 kpc, source at 8 kpc is about 1 mas", () => {
    expect(realEinsteinRadiusMas(1, 13046, 26092)).toBeCloseTo(1.0, 1);
  });
  it("grows with the square root of the mass", () => {
    const one = realEinsteinRadiusMas(1, 1000, 2000);
    const four = realEinsteinRadiusMas(4, 1000, 2000);
    expect(four / one).toBeCloseTo(2);
  });
});
