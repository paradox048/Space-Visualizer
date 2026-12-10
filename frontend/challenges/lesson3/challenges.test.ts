import { describe, expect, it } from "vitest";
import * as real from "../../src/planets";
import { rowsWithPlanets as realRows } from "../../src/planetMarkers";
import { formatPeriod, planetsByStar, rowsWithPlanets } from "./challenges";

describe("1. formatPeriod", () => {
  it("picks hours, days or years", () => {
    expect(formatPeriod(0.4667)).toBe("11.2 hours");
    expect(formatPeriod(4.23)).toBe("4.2 days");
    expect(formatPeriod(2690)).toBe("2,690 days");
    expect(formatPeriod(4383)).toBe("12 years");
  });
  it("matches the real code", () => {
    for (const d of [0.1, 0.99, 1, 99.9, 100, 365.25, 3649, 3650, 60000]) expect(formatPeriod(d)).toBe(real.formatPeriod(d));
  });
});

describe("2. planetsByStar", () => {
  it("groups planets that share a star, in order", () => {
    const map = planetsByStar([7, 3, 7, 7], ["b", "x", "c", "d"]);
    expect(map.get(7)).toEqual(["b", "c", "d"]);
    expect(map.get(3)).toEqual(["x"]);
    expect(map.has(99)).toBe(false);
    expect(map.size).toBe(2);
  });
});

describe("3. rowsWithPlanets", () => {
  it("gives row numbers, not ids", () => {
    const ids = [500, 12, 77, 12];
    const has = (id: number) => id === 12;
    expect(rowsWithPlanets(ids, has)).toEqual([1, 3]);
    expect(rowsWithPlanets(ids, has)).toEqual(realRows(ids, has));
  });
});
