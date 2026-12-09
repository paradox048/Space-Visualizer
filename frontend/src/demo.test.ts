import { describe, expect, it } from "vitest";
import { apiUrl, demoPath } from "./api";

describe("the static demo's stand-in files", () => {
  it("maps every API path the demo needs to a file, ignoring the query", () => {
    expect(demoPath("/api/stars?max_dist_ly=1000")).toBe("stars.json");
    expect(demoPath("/api/stars/named?max_dist_ly=1000")).toBe("named.json");
    expect(demoPath("/api/objects")).toBe("objects.json");
    expect(demoPath("/api/planets")).toBe("planets.json");
    expect(demoPath("/api/constellations")).toBe("constellations.json");
    expect(demoPath("/api/objects/m42/image")).toBe("images/m42.jpg");
  });

  it("has nothing for the endpoints that need a live server", () => {
    expect(demoPath("/api/apod")).toBeNull();
    expect(demoPath("/api/place?ra=1&dec=2&dist_ly=3")).toBeNull();
    expect(demoPath("/api/objects/../../x/image")).toBeNull();
  });

  it("leaves paths alone outside the demo", () => {
    expect(apiUrl("/api/stars?max_dist_ly=300", false)).toBe("/api/stars?max_dist_ly=300");
  });

  it("puts demo files under the site's base folder", () => {
    expect(apiUrl("/api/stars?max_dist_ly=300", true, "/Space-Visualizer/")).toBe(
      "/Space-Visualizer/demo-data/stars.json",
    );
    expect(() => apiUrl("/api/apod", true, "/")).toThrow(/full app/);
  });
});
