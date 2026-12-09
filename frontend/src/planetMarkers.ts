// Small green rings around stars that have known exoplanets, so you can find
// them while flying. The planet list comes from planets.ts.

import * as THREE from "three";
import type { StarTable } from "./starField";

/**
 * Which rows of the star table have planets? Planets are filed by the star's
 * catalog id, and rows change every time a new bubble of stars loads, so we
 * look the ids up again each time.
 */
export function rowsWithPlanets(ids: number[], hasPlanets: (id: number) => boolean): number[] {
  const rows: number[] = [];
  ids.forEach((id, row) => {
    if (hasPlanets(id)) rows.push(row);
  });
  return rows;
}

/** A thin ring drawn on a canvas. */
function ringTexture(): THREE.Texture {
  const size = 64;
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const ctx = canvas.getContext("2d")!;
  ctx.strokeStyle = "rgba(143, 227, 176, 0.9)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
  ctx.stroke();
  return new THREE.CanvasTexture(canvas);
}

export class PlanetMarkers {
  readonly points: THREE.Points;

  constructor() {
    const material = new THREE.PointsMaterial({
      size: 16, // pixels on screen, whatever the distance
      sizeAttenuation: false,
      map: ringTexture(),
      transparent: true,
      depthWrite: false,
    });
    this.points = new THREE.Points(new THREE.BufferGeometry(), material);
  }

  /** Put a ring on every loaded star that has planets. */
  update(table: StarTable, hasPlanets: (id: number) => boolean) {
    const rows = rowsWithPlanets(table.ids, hasPlanets);
    const positions = new Float32Array(rows.length * 3);
    rows.forEach((row, i) => positions.set(table.positions.subarray(row * 3, row * 3 + 3), i * 3));
    this.points.geometry.dispose();
    this.points.geometry = new THREE.BufferGeometry();
    this.points.geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  }
}
