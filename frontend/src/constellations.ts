// Constellation stick figures, drawn between the real stars in 3D.
//
// From the Sun they look like the usual figures. Fly a few hundred light years
// away and they come apart, because the stars in a constellation only look
// close together: they are at very different distances from us.

import * as THREE from "three";
import type { ConstellationColumns } from "./api";
import { equatorialToScene } from "./astro";

/** Both ends of every line, in scene coordinates: 6 numbers per line. */
export function segmentPositions(cols: ConstellationColumns): Float32Array {
  const out = new Float32Array(cols.count * 6);
  for (let i = 0; i < cols.count; i++) {
    out.set(equatorialToScene(cols.x1[i], cols.y1[i], cols.z1[i]), i * 6);
    out.set(equatorialToScene(cols.x2[i], cols.y2[i], cols.z2[i]), i * 6 + 3);
  }
  return out;
}

export function createConstellationLines(cols: ConstellationColumns): THREE.LineSegments {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(segmentPositions(cols), 3));
  const material = new THREE.LineBasicMaterial({
    color: 0x6f8fd0,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  return new THREE.LineSegments(geometry, material);
}
