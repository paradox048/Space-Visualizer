// Finds the star under the mouse. With 100,000+ points, three.js's built-in
// Raycaster is awkward (its threshold is in world units, so far stars are hard
// to hit). Instead we project every star onto the screen and look for the
// closest one in pixels, preferring brighter stars.

import * as THREE from "three";
import type { StarTable } from "./starField";
import { apparentMagnitude } from "./astro";

const tmp = new THREE.Vector3();

export function pickStar(
  table: StarTable,
  camera: THREE.PerspectiveCamera,
  mouseX: number,
  mouseY: number,
  width: number,
  height: number,
  limitMag: number,
  radiusPx = 10,
): number | null {
  let best: number | null = null;
  let bestScore = Infinity;
  const camPos = camera.position;

  for (let i = 0; i < table.count; i++) {
    tmp.fromArray(table.positions, i * 3);
    const distLy = tmp.distanceTo(camPos);
    const m = apparentMagnitude(table.absmag[i], distLy);
    if (m > limitMag + 1) continue; // invisible from here, can't click it

    tmp.project(camera); // now in -1..1 screen space, z > 1 means behind us
    if (tmp.z > 1) continue;
    const sx = (tmp.x * 0.5 + 0.5) * width;
    const sy = (-tmp.y * 0.5 + 0.5) * height;
    const dPx = Math.hypot(sx - mouseX, sy - mouseY);
    if (dPx > radiusPx) continue;

    // Mostly "closest to the cursor", with a nudge toward brighter stars.
    const score = dPx + m;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}
