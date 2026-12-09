import { describe, expect, it } from "vitest";
import { formatPeriod, planetLine, planetsByStar } from "./planets";

describe("planetsByStar", () => {
  it("groups planets under their star's id", () => {
    const map = planetsByStar({
      count: 3,
      star_id: [16496, 113020, 113020],
      name: ["eps Eri b", "GJ 876 c", "GJ 876 b"],
      host: ["eps Eri", "GJ 876", "GJ 876"],
      period_days: [2690, 30.09, 61.12],
      radius_earth: [null, 13.9, 13.3],
      mass_earth: [209.8, 226.9, 723.2],
      year: [2000, 2000, 1998],
      method: ["Radial Velocity", "Radial Velocity", "Radial Velocity"],
    });
    expect(map.get(16496)?.map((p) => p.name)).toEqual(["eps Eri b"]);
    expect(map.get(113020)?.length).toBe(2);
    expect(map.get(0)).toBeUndefined();
  });
});

describe("planetLine", () => {
  it("uses radius when known, otherwise mass", () => {
    expect(planetLine({ name: "eps Eri b", periodDays: 2690, radiusEarth: null, massEarth: 209.8, year: 2000, method: "" }))
      .toBe("eps Eri b, 210× Earth's mass, year of 2,690 days, found 2000");
    expect(planetLine({ name: "X b", periodDays: 0.5, radiusEarth: 1.04, massEarth: 2, year: null, method: "" }))
      .toBe("X b, 1.0× Earth's size, year of 12.0 hours");
  });

  it("formats orbits from hours to years", () => {
    expect(formatPeriod(4.2308)).toBe("4.2 days");
    expect(formatPeriod(36525)).toBe("100 years");
  });
});
