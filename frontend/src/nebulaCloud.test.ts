import { describe, expect, it } from "vitest";
import { nebulaCloud, pixelUnder, seededRandom } from "./nebulaCloud";

describe("seededRandom", () => {
  it("gives the same numbers for the same seed, and different ones otherwise", () => {
    const a = seededRandom("orion"), b = seededRandom("orion"), c = seededRandom("crab");
    const seqA = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(seqA);
    expect([c(), c(), c()]).not.toEqual(seqA);
    for (const v of seqA) expect(v >= 0 && v < 1).toBe(true);
  });
});

describe("nebulaCloud", () => {
  it("keeps every dot inside the nebula and is the same every time", () => {
    const size = 24;
    const cloud = nebulaCloud("m42", 500, size);
    expect(cloud.positions.length).toBe(1500);
    for (let i = 0; i < 500; i++) {
      const [x, y, z] = cloud.positions.subarray(i * 3, i * 3 + 3);
      expect(Math.hypot(x, y, z)).toBeLessThanOrEqual(size / 2 + 1e-4);
      expect(cloud.brightness[i]).toBeGreaterThan(0.3);
    }
    expect(nebulaCloud("m42", 500, size).positions).toEqual(cloud.positions);
  });

  it("has real depth, so it doesn't vanish when seen edge-on", () => {
    const { positions } = nebulaCloud("ring", 800, 10);
    const zs = Array.from({ length: 800 }, (_, i) => positions[i * 3 + 2]);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(1);
  });
});

describe("pixelUnder", () => {
  it("maps the plane's corners and centre to the picture's", () => {
    expect(pixelUnder(-5, 5, 10, 100, 50)).toEqual([0, 0]); // top left
    expect(pixelUnder(5, -5, 10, 100, 50)).toEqual([99, 49]); // bottom right
    expect(pixelUnder(0, 0, 10, 100, 50)).toEqual([50, 25]);
    expect(pixelUnder(99, -99, 10, 100, 50)).toEqual([99, 49]); // clamped
  });
});
