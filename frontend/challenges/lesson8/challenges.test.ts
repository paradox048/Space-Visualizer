import { describe, expect, it } from "vitest";
import * as real from "../../src/api";
import { apiUrl, demoPath } from "./challenges";

const paths = [
  "/api/stars?max_dist=300&limit_mag=7", "/api/stars/named", "/api/objects", "/api/planets",
  "/api/constellations", "/api/objects/m42/image", "/api/objects/gaia-bh1/image",
  "/api/apod", "/api/place?ra=1&dec=2", "/api/objects/../../secret/image", "/api/sky/visible",
];

describe("1. demoPath", () => {
  it("maps the API to files", () => {
    expect(demoPath("/api/stars?max_dist=300")).toBe("stars.json");
    expect(demoPath("/api/objects/m42/image")).toBe("images/m42.jpg");
    expect(demoPath("/api/apod")).toBeNull();
  });
  it("refuses sneaky ids", () => {
    expect(demoPath("/api/objects/../../secret/image")).toBeNull();
  });
  it("matches the real code", () => {
    for (const p of paths) expect(demoPath(p)).toBe(real.demoPath(p));
  });
});

describe("2. apiUrl", () => {
  it("leaves the full app alone", () => {
    expect(apiUrl("/api/apod", false, "/Space-Visualizer/")).toBe("/api/apod");
  });
  it("points the demo at its files", () => {
    expect(apiUrl("/api/objects", true, "/Space-Visualizer/")).toBe("/Space-Visualizer/demo-data/objects.json");
    expect(() => apiUrl("/api/apod", true, "/")).toThrow();
  });
  it("matches the real code", () => {
    for (const p of paths.filter((p) => real.demoPath(p) !== null)) expect(apiUrl(p, true, "/x/")).toBe(real.apiUrl(p, true, "/x/"));
  });
});
