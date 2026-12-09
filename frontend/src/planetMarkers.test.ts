import { describe, expect, it } from "vitest";
import { rowsWithPlanets } from "./planetMarkers";

describe("rowsWithPlanets", () => {
  it("finds the rows whose star id has planets", () => {
    const withPlanets = new Set([16496, 113357]);
    expect(rowsWithPlanets([0, 32263, 16496, 113357], (id) => withPlanets.has(id))).toEqual([2, 3]);
  });

  it("follows the stars, not the rows, when a new bubble loads", () => {
    const withPlanets = new Set([16496]);
    expect(rowsWithPlanets([0, 16496], (id) => withPlanets.has(id))).toEqual([1]);
    expect(rowsWithPlanets([0, 5, 9, 16496], (id) => withPlanets.has(id))).toEqual([3]);
  });
});
