import { describe, expect, it } from "vitest";
import { ABSMAG_RANGE, blend, CI_RANGE, easeInOut, HEIGHT, hrPoint, hrPositions, WIDTH } from "./hrDiagram";

describe("hrPoint", () => {
  it("puts hot stars left, cool stars right, bright stars up", () => {
    const sirius = hrPoint(0.0, 1.4);
    const sun = hrPoint(0.65, 4.83);
    const proxima = hrPoint(1.8, 15.5);
    const betelgeuse = hrPoint(1.5, -5.9);
    expect(sirius[0]).toBeLessThan(sun[0]);
    expect(sun[0]).toBeLessThan(proxima[0]);
    expect(betelgeuse[1]).toBeGreaterThan(sun[1]);
    expect(proxima[1]).toBeLessThan(sun[1]);
  });

  it("keeps odd values on the chart", () => {
    const [x, y, z] = hrPoint(9, -40);
    expect(x).toBe(WIDTH / 2);
    expect(y).toBe(HEIGHT / 2);
    expect(z).toBe(0);
    expect(hrPoint(CI_RANGE[0], ABSMAG_RANGE[1])).toEqual([-WIDTH / 2, -HEIGHT / 2, 0]);
  });

  it("does every star at once", () => {
    const out = hrPositions([0, 1], [0, 10]);
    expect([...out.subarray(3, 6)]).toEqual(hrPoint(1, 10).map(Math.fround));
  });
});

describe("blend and easeInOut", () => {
  it("goes from one layout to the other", () => {
    const a = new Float32Array([0, 10]);
    const b = new Float32Array([10, 20]);
    expect([...blend(a, b, 0.5, new Float32Array(2))]).toEqual([5, 15]);
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBe(0.5);
    expect(easeInOut(1)).toBe(1);
  });
});
