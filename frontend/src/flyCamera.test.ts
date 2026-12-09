import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { anglesFromDirection, forwardFromAngles } from "./flyCamera";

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
