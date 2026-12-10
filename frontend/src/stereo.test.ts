import { describe, expect, it } from "vitest";
import { eyeSeparation } from "./stereo";

describe("eyeSeparation", () => {
  it("grows with the distance to what you look at", () => {
    expect(eyeSeparation(30)).toBeCloseTo(1);
    expect(eyeSeparation(3000)).toBeCloseTo(100);
    expect(eyeSeparation(0)).toBeGreaterThan(0);
  });
});
