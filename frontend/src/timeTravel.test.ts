import { describe, expect, it } from "vitest";
import type { StarColumns } from "./api";
import { describeKyr, moveAlong, starVelocities } from "./timeTravel";

/** Alpha Centauri A, as /api/stars sends it (ly, and ly per 1000 years). */
function alphaCen(withVelocity = true): StarColumns {
  const cols: StarColumns = {
    count: 1, id: [71456], name: ["Rigil Kentaurus"],
    x: [-1.615], y: [-1.351], z: [-3.773], dist_ly: [4.34], mag: [-0.01], absmag: [4.38],
    r: [1], g: [1], b: [1], spect: ["G2V"], con: ["Cen"],
  };
  if (withVelocity) Object.assign(cols, { vx: [-0.02355], vy: [0.08076], vz: [0.08125] });
  return cols;
}

describe("starVelocities", () => {
  it("keeps the Sun still and turns the axes like the positions", () => {
    const v = starVelocities(alphaCen());
    expect([...v.subarray(0, 3)]).toEqual([0, 0, 0]);
    // scene = (x, z, -y)
    expect(v[3]).toBeCloseTo(-0.02355);
    expect(v[4]).toBeCloseTo(0.08125);
    expect(v[5]).toBeCloseTo(-0.08076);
  });

  it("leaves everything still when the columns are missing", () => {
    expect([...starVelocities(alphaCen(false))]).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe("moveAlong", () => {
  it("is position plus velocity times time", () => {
    const out = moveAlong(new Float32Array([1, 2, 3]), new Float32Array([0.5, 0, -1]), 4, new Float32Array(3));
    expect([...out]).toEqual([3, 2, -1]);
  });

  it("brings Alpha Centauri closest about 28,000 years from now", () => {
    // Real numbers: it gets to about 3 light years from the Sun in roughly 28,000 years.
    const cols = alphaCen();
    const start = new Float32Array([cols.x[0], cols.y[0], cols.z[0]]);
    const vel = new Float32Array([cols.vx![0], cols.vy![0], cols.vz![0]]);
    const out = new Float32Array(3);
    let best = { kyr: 0, dist: Infinity };
    for (let kyr = 0; kyr <= 60; kyr++) {
      const [x, y, z] = moveAlong(start, vel, kyr, out);
      const dist = Math.hypot(x, y, z);
      if (dist < best.dist) best = { kyr, dist };
    }
    expect(best.kyr).toBeGreaterThan(24);
    expect(best.kyr).toBeLessThan(32);
    expect(best.dist).toBeLessThan(3.3);
  });
});

describe("describeKyr", () => {
  it("says the time in words", () => {
    expect(describeKyr(0)).toBe("Today");
    expect(describeKyr(12)).toBe("12,000 years from now");
    expect(describeKyr(-40)).toBe("40,000 years ago");
  });
});
