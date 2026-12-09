import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { anglesFromDirection, forwardFromAngles, twoFingerChange } from "./flyCamera";

describe("forwardFromAngles", () => {
  it("looks down -z when both angles are zero", () => {
    const f = forwardFromAngles(0, 0);
    expect(f.x).toBeCloseTo(0);
    expect(f.y).toBeCloseTo(0);
    expect(f.z).toBeCloseTo(-1);
  });

  it("looks straight up at pitch +90 degrees", () => {
    expect(forwardFromAngles(1.2, Math.PI / 2).y).toBeCloseTo(1);
  });

  it("always gives a vector of length 1", () => {
    expect(forwardFromAngles(0.7, -0.4).length()).toBeCloseTo(1);
  });
});

describe("anglesFromDirection", () => {
  it("undoes forwardFromAngles", () => {
    const dir = new THREE.Vector3(3, -2, 5);
    const { yaw, pitch } = anglesFromDirection(dir);
    const back = forwardFromAngles(yaw, pitch);
    const expected = dir.normalize();
    expect(back.x).toBeCloseTo(expected.x);
    expect(back.y).toBeCloseTo(expected.y);
    expect(back.z).toBeCloseTo(expected.z);
  });
});

describe("twoFingerChange", () => {
  it("spreading the fingers to twice as far apart gives scale 2", () => {
    const g = twoFingerChange({ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 50, y: 100 }, { x: 250, y: 100 });
    expect(g.scale).toBeCloseTo(2);
    expect(g.dx).toBeCloseTo(0);
    expect(g.dy).toBeCloseTo(0);
  });

  it("dragging both fingers moves the middle point without scaling", () => {
    const g = twoFingerChange({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 30, y: 40 }, { x: 130, y: 40 });
    expect(g.scale).toBeCloseTo(1);
    expect(g.dx).toBeCloseTo(30);
    expect(g.dy).toBeCloseTo(40);
  });

  it("doesn't divide by zero when both fingers start at the same spot", () => {
    expect(twoFingerChange({ x: 5, y: 5 }, { x: 5, y: 5 }, { x: 0, y: 5 }, { x: 10, y: 5 }).scale).toBe(1);
  });
});
