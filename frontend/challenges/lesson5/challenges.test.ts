import { describe, expect, it } from "vitest";
import * as real from "../../src/nebulaCloud";
import { gaussian, pixelUnder, seededRandom } from "./challenges";

describe("1. seededRandom", () => {
  it("repeats itself for the same seed", () => {
    const a = seededRandom("orion"), b = seededRandom("orion");
    for (let i = 0; i < 20; i++) expect(a()).toBe(b());
  });
  it("differs for different seeds", () => {
    const a = seededRandom("orion"), b = seededRandom("lagoon");
    const same = Array.from({ length: 20 }, () => a() === b()).filter(Boolean).length;
    expect(same).toBeLessThan(3);
  });
  it("stays in 0..1 and spreads out evenly", () => {
    const r = seededRandom("crab");
    const xs = Array.from({ length: 5000 }, r);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThan(1);
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    expect(mean).toBeCloseTo(0.5, 1);
  });
});

describe("2. gaussian", () => {
  it("has mean 0 and spread 1", () => {
    const r = seededRandom("bell");
    const xs = Array.from({ length: 20000 }, () => gaussian(r));
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length);
    expect(mean).toBeCloseTo(0, 1);
    expect(sd).toBeCloseTo(1, 1);
    // About 68% of a bell curve is within one spread of the middle.
    expect(xs.filter((x) => Math.abs(x) < 1).length / xs.length).toBeCloseTo(0.68, 1);
  });
  it("never gives Infinity, even when rand() returns 0", () => {
    expect(Number.isFinite(gaussian(() => 0))).toBe(true);
  });
});

describe("3. pixelUnder", () => {
  it("finds the corners and the middle", () => {
    expect(pixelUnder(-5, 5, 10, 100, 50)).toEqual([0, 0]); // top left
    expect(pixelUnder(5, -5, 10, 100, 50)).toEqual([99, 49]); // bottom right, not 100 or 50
    expect(pixelUnder(0, 0, 10, 100, 50)).toEqual([50, 25]);
  });
  it("clamps points outside the photo", () => {
    expect(pixelUnder(-50, 50, 10, 100, 50)).toEqual([0, 0]);
  });
  it("matches the real code", () => {
    for (const [x, y] of [[1.3, -2.2], [-4.9, 0.1], [3, 3]]) expect(pixelUnder(x, y, 10, 64, 48)).toEqual(real.pixelUnder(x, y, 10, 64, 48));
  });
});
